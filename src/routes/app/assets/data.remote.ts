import * as v from "valibot";
import { command, form, getRequestEvent } from "$app/server";
import { error, invalid } from "@sveltejs/kit";
import { createAsset, deleteAsset, updateAsset } from "#lib/app/assets.ts";
import { AppError } from "#lib/domain/error.ts";
import { lookupQuote } from "#lib/server/quotes.ts";


export const addAsset = form(
  v.object({
    symbol: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(16)),
    name: v.pipe(v.string(), v.trim(), v.nonEmpty()),
    price: v.pipe(v.number(), v.minValue(0)),
    currency: v.picklist(["USD", "PLN", "EUR"]),
    type: v.picklist(["STOCK", "ETF", "CFD", "CASH", "BOUND"])
  }),
  async ({ symbol, name, price, currency, type }, issue) => {
    const user = getRequestEvent().locals.user;
    if (!user) error(401, "Unauthorized");
    try {
      await createAsset(user.id, {
        symbol: symbol.toUpperCase(),
        name,
        price: Math.round(price * 100),
        currency,
        type
      });
    } catch (e) {
      if (e instanceof AppError && e.code === "SYMBOL_TAKEN") {
        invalid(issue.symbol(e.message));
      }
      throw e;
    }

    return { created: true };
  }
);

const requireUser = () => {
  const user = getRequestEvent().locals.user;
  if (!user) error(401, "Unauthorized");
  return user;
};

export const saveAsset = form(
  v.object({
    id: v.optional(v.string()), // empty or missing means create
    symbol: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(16)),
    name: v.pipe(v.string(), v.trim(), v.nonEmpty()),
    price: v.pipe(v.number(), v.minValue(0)),
    currency: v.picklist(["USD", "PLN", "EUR"]),
    type: v.picklist(["STOCK", "ETF", "CFD", "CASH", "BOUND"])
  }),
  async ({ id, symbol, name, price, currency, type }, issue) => {
    const user = requireUser();
    const values = {
      symbol: symbol.toUpperCase(),
      name,
      price: Math.round(price * 100), // input is major units, stored in minor
      currency,
      type
    };

    try {
      if (id) await updateAsset(user.id, id, values);
      else await createAsset(user.id, values);
    } catch (e) {
      if (e instanceof AppError) {
        if (e.code === "SYMBOL_TAKEN") invalid(issue.symbol(e.message));
        if (e.code === "NOT_FOUND") error(404, e.message);
      }
      throw e;
    }

    return { saved: true };
  }
);

export const removeAsset = command(v.pipe(v.string(), v.nonEmpty()), async (id) => {
  const user = requireUser();
  try {
    await deleteAsset(user.id, id);
  } catch (e) {
    if (e instanceof AppError) {
      error(e.code === "NOT_FOUND" ? 404 : 409, e.message);
    }
    throw e;
  }
});

export const lookupSymbol = command(
  v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(16)),
  async (symbol) => {
    requireUser();
    try {
      return await lookupQuote(symbol);
    } catch (e) {
      if (e instanceof AppError) error(e.code === "UPSTREAM" ? 502 : 404, e.message);
      throw e;
    }
  }
);
