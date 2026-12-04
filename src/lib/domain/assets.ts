export const ASSET_TYPES = ["STOCK", "ETF", "CFD", "CASH", "BOUND"] as const;
export const CURRENCIES = ["PLN", "USD", "EUR"] as const;
export const ASSET_SORTS = ["symbol", "name", "type", "currency", "price", "created_at"] as const;

export type AssetType = (typeof ASSET_TYPES)[number];
export type Currency = (typeof CURRENCIES)[number];
export type AssetSort = (typeof ASSET_SORTS)[number];

export type AssetQuery = {
  search?: string;
  type?: AssetType;
  currency?: Currency;
  sort?: AssetSort;
  dir?: "asc" | "desc";
};
