import { asset, holding } from "#lib/server/db/schema.ts";
import { sql, eq, SQL, and, asc, desc, count, isNull } from "drizzle-orm/sql";
import { db } from "../server/db";
import { ensureRates, valueInBase } from "#lib/fx.ts";
import type { PagedQuery } from "#lib/domain/paged.ts";
import type { HoldingQuery } from "#lib/domain/holdings.ts";
import { AppError } from "#lib/domain/error.ts";
import { logEvent } from "./events";

export const getTotalHoldingsValue = async (userId: string): Promise<number> => {
  await ensureRates();
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${valueInBase()}), 0)` })
    .from(holding)
    .innerJoin(asset, eq(holding.asset_id, asset.id))
    .where(eq(holding.user_id, userId));
  return row.total;
};


const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;

// profit/loss in the asset's own currency, null when the buy price is unknown
const pnlExpr = sql<number | null>`
  case when coalesce(${holding.base_price}, 0) > 0
    then ${holding.amount} * (${asset.price} - ${holding.base_price})
  end
`;

const SORT_COLUMNS = {
  symbol: asset.symbol,
  name: asset.name,
  type: asset.type,
  amount: holding.amount,
  base_price: holding.base_price,
  price: asset.price,
  value: valueInBase,
  pnl: pnlExpr
};

export const getHoldings = async (
  userId: string,
  query: Partial<PagedQuery> & HoldingQuery = {}
) => {
  await ensureRates();
  const value = valueInBase(); // call it once and reuse it everywhere below

  const sortColumns = {
    symbol: asset.symbol,
    name: asset.name,
    type: asset.type,
    amount: holding.amount,
    base_price: holding.base_price,
    price: asset.price,
    value,
    pnl: pnlExpr
  };

  const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
  const page = Math.max(query.page ?? 0, 0);

  const conditions: SQL[] = [eq(holding.user_id, userId)];

  if (query.search) {
    const pattern = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      sql`(${asset.symbol} like ${pattern} escape '\\' or ${asset.name} like ${pattern} escape '\\')`
    );
  }
  if (query.type) conditions.push(eq(asset.type, query.type));
  if (query.currency) conditions.push(eq(asset.currency, query.currency));

  const where = and(...conditions);

  const column = sortColumns[query.sort ?? "value"];
  const order = query.dir === "asc" ? asc(column) : desc(column);

  const [{ count: total }] = await db
    .select({ count: count() })
    .from(holding)
    .innerJoin(asset, eq(holding.asset_id, asset.id))
    .where(where);

  const entries = await db
    .select({
      asset,
      amount: holding.amount,
      base_price: holding.base_price,
      valueBase: value.as("value_base"), // was valueInBase.as(...)
      pnl: pnlExpr.as("pnl")
    })
    .from(holding)
    .innerJoin(asset, eq(holding.asset_id, asset.id))
    .where(where)
    .orderBy(order, asc(asset.id))
    .limit(limit)
    .offset(page * limit);

  return {
    entries,
    pages: Math.max(Math.ceil(total / limit), 1),
    per_page: limit,
    total
  };
};

// assets this user doesn't hold yet, for the "new holding" dropdown
export const getAvailableAssets = async (userId: string) =>
  await db
    .select({ id: asset.id, symbol: asset.symbol, name: asset.name, currency: asset.currency })
    .from(asset)
    .leftJoin(holding, and(eq(holding.asset_id, asset.id), eq(holding.user_id, userId)))
    .where(isNull(holding.asset_id))
    .orderBy(asc(asset.symbol));

type HoldingValues = { amount: number; base_price: number }; // base_price in minor units

const mine = (userId: string, assetId: string) =>
  and(eq(holding.user_id, userId), eq(holding.asset_id, assetId));

export const createHolding = (userId: string, assetId: string, values: HoldingValues) =>
  db.transaction((tx) => {
    const found = tx.select({ id: asset.id }).from(asset).where(eq(asset.id, assetId)).get();
    if (!found) throw new AppError("NOT_FOUND", "Asset not found");

    const existing = tx.select({ id: holding.asset_id }).from(holding).where(mine(userId, assetId)).get();
    if (existing) {
      throw new AppError("HOLDING_EXISTS", "You already hold this asset, edit that position instead");
    }

    tx.insert(holding).values({ user_id: userId, asset_id: assetId, ...values }).run();
    logEvent(tx, {
      type: "CREATE",
      target_id: assetId,
      user_id: userId,
      payload: { asset_id: assetId, ...values }
    });
  });

export const updateHolding = (userId: string, assetId: string, values: HoldingValues) =>
  db.transaction((tx) => {
    const existing = tx.select().from(holding).where(mine(userId, assetId)).get();
    if (!existing) throw new AppError("NOT_FOUND", "Holding not found");

    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const key of Object.keys(values) as (keyof HoldingValues)[]) {
      const before = existing[key] ?? 0;
      if (before !== values[key]) changes[key] = { from: before, to: values[key] };
    }
    if (Object.keys(changes).length === 0) return;

    tx.update(holding).set(values).where(mine(userId, assetId)).run();
    logEvent(tx, {
      type: "UPDATE",
      target_id: assetId,
      user_id: userId,
      payload: { changes }
    });
  });

export const deleteHolding = (userId: string, assetId: string) =>
  db.transaction((tx) => {
    const existing = tx.select().from(holding).where(mine(userId, assetId)).get();
    if (!existing) throw new AppError("NOT_FOUND", "Holding not found");

    tx.delete(holding).where(mine(userId, assetId)).run();
    logEvent(tx, {
      type: "DELETE",
      target_id: assetId,
      user_id: userId,
      payload: existing
    });
  });
