import { FINNHUB_API_KEY } from "$app/env/private";
import { CURRENCIES, type Currency } from "#lib/domain/assets.ts";
import { AppError } from "#lib/domain/error.ts";

export type Quote = {
  symbol: string;
  name: string;
  price: number; // major units, e.g. 231.13
  currency: Currency;
};

const TTL = 60_000; // protects the free-tier rate limit
const cache = new Map<string, { at: number; value: Quote }>();

async function get<T>(path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`https://finnhub.io/api/v1${path}?${new URLSearchParams(params)}`, {
    headers: { "X-Finnhub-Token": FINNHUB_API_KEY },
    signal: AbortSignal.timeout(5000)
  });
  if (res.status === 429) throw new AppError("UPSTREAM", "Quote provider rate limit reached, try again in a minute");
  if (!res.ok) throw new AppError("UPSTREAM", `Quote provider returned ${res.status}`);
  return await res.json();
}

export async function lookupQuote(rawSymbol: string): Promise<Quote> {
  const symbol = rawSymbol.trim().toUpperCase();

  const hit = cache.get(symbol);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const [q, profile] = await Promise.all([
    get<{ c: number }>("/quote", { symbol }),
    get<{ name?: string; currency?: string }>("/stock/profile2", { symbol })
  ]);

  // unknown tickers come back as c: 0 and an empty profile
  if (!q.c || !profile.name) throw new AppError("NOT_FOUND", `No data found for ${symbol}`);

  if (!(CURRENCIES as readonly string[]).includes(profile.currency ?? "")) {
    throw new AppError("NOT_FOUND", `Currency ${profile.currency} isn't supported by the app`);
  }

  const value: Quote = {
    symbol,
    name: profile.name,
    price: q.c,
    currency: profile.currency as Currency
  };
  cache.set(symbol, { at: Date.now(), value });
  return value;
}
