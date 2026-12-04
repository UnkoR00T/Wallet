import { sql } from "drizzle-orm";
import { asset, holding } from "./server/db/schema";

export type Currency = "USD" | "PLN" | "EUR";
export const BASE: Currency = "PLN";

const TTL = 60 * 60 * 1000; // refresh at most once an hour

let rates: Record<Currency, number> = { PLN: 1, USD: 3.65, EUR: 4.25 };
let fetchedAt = 0;
let inflight: Promise<void> | null = null;

async function fetchRate(from: "usd" | "eur"): Promise<number> {
  const res = await fetch(`https://api.frankfurter.dev/v2/rate/${from}/pln`, {
    signal: AbortSignal.timeout(5000)
  });
  if (!res.ok) throw new Error(`FX API returned ${res.status}`);

  const { rate } = await res.json();
  if (typeof rate !== "number" || !(rate > 0)) throw new Error("FX API returned a bad rate");
  return rate;
}

export async function ensureRates() {
  if (Date.now() - fetchedAt < TTL) return;

  inflight ??= (async () => {
    try {
      const [usd, eur] = await Promise.all([fetchRate("usd"), fetchRate("eur")]);
      rates = { PLN: 1, USD: usd, EUR: eur };
      fetchedAt = Date.now();
    } catch (e) {
      console.error("FX refresh failed, keeping previous rates:", e);
      fetchedAt = Date.now() - TTL + 5 * 60 * 1000; // retry in 5 minutes
    } finally {
      inflight = null;
    }
  })();

  await inflight;
}

export const getRates = () => ({ ...rates, fetchedAt });

// a function now, so it always uses the current rates
export const valueInBase = () => sql<number>`
  ${holding.amount} * ${asset.price} * (
    case ${asset.currency}
      when 'USD' then ${rates.USD}
      when 'EUR' then ${rates.EUR}
      else ${rates.PLN}
    end
  )
`;
