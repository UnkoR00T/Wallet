import * as v from "valibot";
import { command, form, getRequestEvent } from "$app/server";
import { error, invalid } from "@sveltejs/kit";
import { createHolding, deleteHolding, updateHolding } from "#lib/app/holdings.ts";
import { AppError } from "#lib/domain/error.ts";

const requireUser = () => {
  const user = getRequestEvent().locals.user;
  if (!user) error(401, "Unauthorized");
  return user;
};

export const saveHolding = form(
  v.object({
    editing: v.optional(v.string()), // "1" when editing, empty when creating
    asset_id: v.pipe(v.string(), v.nonEmpty("Choose an asset")),
    amount: v.pipe(v.number(), v.decimal(), v.minValue(0.0001, "Amount must be at least 0.0001")),
    base_price: v.optional(v.pipe(v.number(), v.finite(), v.minValue(0)), 0)
  }),
  async ({ editing, asset_id, amount, base_price }, issue) => {
    const user = requireUser();
    const values = {
      amount,
      base_price: Math.round(base_price * 100) // input is major units, stored in minor
    };

    try {
      if (editing) updateHolding(user.id, asset_id, values);
      else createHolding(user.id, asset_id, values);
    } catch (e) {
      if (e instanceof AppError) {
        if (e.code === "HOLDING_EXISTS") invalid(issue.asset_id(e.message));
        if (e.code === "NOT_FOUND") error(404, e.message);
      }
      throw e;
    }

    return { saved: true };
  }
);

export const removeHolding = command(v.pipe(v.string(), v.nonEmpty()), async (assetId) => {
  const user = requireUser();
  try {
    deleteHolding(user.id, assetId);
  } catch (e) {
    if (e instanceof AppError && e.code === "NOT_FOUND") error(404, e.message);
    throw e;
  }
});
