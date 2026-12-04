import type { Paged, PagedQuery } from "#lib/domain/paged.ts";
import { asset, holding } from "#lib/server/db/schema.ts";
import { count, sql, eq, gt, desc, SQL, and, asc, ne } from "drizzle-orm/sql";
import { db } from "../server/db";
import { ensureRates, valueInBase } from "#lib/fx.ts";
import type { AssetQuery } from "#lib/domain/assets.ts";
import { AppError } from "#lib/domain/error.ts";
import { logEvent } from "./events";

export const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;
const SORT_COLUMNS = {
  symbol: asset.symbol,
  name: asset.name,
  type: asset.type,
  currency: asset.currency,
  price: asset.price,
  created_at: asset.created_at
};
type AssetValues = {
  symbol: string;
  name: string;
  price: number; // minor units
  currency: "USD" | "PLN" | "EUR";
  type: "STOCK" | "ETF" | "CFD" | "CASH" | "BOUND";
};
export const getAssets = async (
  query: Partial<PagedQuery> & AssetQuery = {}
): Promise<Paged<typeof asset.$inferSelect>> => {
  const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
  const page = Math.max(query.page ?? 0, 0);

  const conditions: SQL[] = [];

  if (query.search) {
    // escape LIKE wildcards so "100%" or "a_b" are searched literally
    const pattern = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      sql`(${asset.symbol} like ${pattern} escape '\\' or ${asset.name} like ${pattern} escape '\\')`
    );
  }
  if (query.type) conditions.push(eq(asset.type, query.type));
  if (query.currency) conditions.push(eq(asset.currency, query.currency));

  const where = conditions.length ? and(...conditions) : undefined;

  const column = SORT_COLUMNS[query.sort ?? "symbol"];
  const order = query.dir === "desc" ? desc(column) : asc(column);

  const [{ count: total }] = await db.select({ count: count() }).from(asset).where(where);

  const entries = await db
    .select()
    .from(asset)
    .where(where)
    .orderBy(order, asc(asset.id)) // id as tiebreaker keeps paging stable
    .limit(limit)
    .offset(page * limit);

  return {
    entries,
    pages: Math.max(Math.ceil(total / limit), 1),
    per_page: limit,
    total
  };
};

export const createAsset = (userId: string, values: AssetValues) =>
  db.transaction((tx) => {
    const inserted = tx
      .insert(asset)
      .values(values)
      .onConflictDoNothing()
      .returning({ id: asset.id })
      .all();

    if (inserted.length === 0) {
      throw new AppError("SYMBOL_TAKEN", "An asset with this symbol already exists");
    }

    const id = inserted[0].id;
    logEvent(tx, { type: "CREATE", target_id: id, user_id: userId, payload: values });
    return id;
  });

export const updateAsset = (userId: string, id: string, values: AssetValues) =>
  db.transaction((tx) => {
    const existing = tx.select().from(asset).where(eq(asset.id, id)).get();
    if (!existing) throw new AppError("NOT_FOUND", "Asset not found");

    const clash = tx
      .select({ id: asset.id })
      .from(asset)
      .where(and(eq(asset.symbol, values.symbol), ne(asset.id, id)))
      .get();
    if (clash) throw new AppError("SYMBOL_TAKEN", "An asset with this symbol already exists");

    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const key of Object.keys(values) as (keyof AssetValues)[]) {
      if (existing[key] !== values[key]) changes[key] = { from: existing[key], to: values[key] };
    }
    if (Object.keys(changes).length === 0) return;

    tx.update(asset).set(values).where(eq(asset.id, id)).run();
    logEvent(tx, { type: "UPDATE", target_id: id, user_id: userId, payload: { changes } });
  });

export const deleteAsset = (userId: string, id: string) =>
  db.transaction((tx) => {
    const existing = tx.select().from(asset).where(eq(asset.id, id)).get();
    if (!existing) throw new AppError("NOT_FOUND", "Asset not found");

    const held = tx
      .select({ held: count() })
      .from(holding)
      .where(eq(holding.asset_id, id))
      .get()?.held ?? 0;
    if (held > 0) {
      throw new AppError("ASSET_IN_USE", `Held in ${held} portfolio position(s), it can't be deleted`);
    }

    tx.delete(asset).where(eq(asset.id, id)).run();
    logEvent(tx, { type: "DELETE", target_id: id, user_id: userId, payload: existing });
  });

export const getBiggestAssets = async (userId: string, limit = 30) => {
  await ensureRates();
  const value = valueInBase();

  return await db
    .select({
      asset,
      amount: holding.amount,
      value: sql<number>`${holding.amount} * ${asset.price}`,
      valueBase: value.as("value_base")
    })
    .from(holding)
    .innerJoin(asset, eq(holding.asset_id, asset.id))
    .where(eq(holding.user_id, userId))
    .orderBy(desc(value))
    .limit(limit);
};
