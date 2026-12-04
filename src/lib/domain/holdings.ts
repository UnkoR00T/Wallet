import type { AssetType, Currency } from "./assets.ts";

export const HOLDING_SORTS = [
  "symbol", "name", "type", "amount", "base_price", "price", "value", "pnl"
] as const;
export type HoldingSort = (typeof HOLDING_SORTS)[number];

export type HoldingQuery = {
  search?: string;
  type?: AssetType;
  currency?: Currency;
  sort?: HoldingSort;
  dir?: "asc" | "desc";
};
