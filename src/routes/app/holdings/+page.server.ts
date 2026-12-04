import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { getAvailableAssets, getHoldings } from "#lib/app/holdings.ts";
import { ASSET_TYPES, CURRENCIES } from "#lib/domain/assets.ts";
import { HOLDING_SORTS } from "#lib/domain/holdings.ts";

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | undefined =>
  allowed.find((a) => a === value);

export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.user) redirect(303, "/auth/login");

  const sp = url.searchParams;

  const query = {
    search: sp.get("q")?.trim().slice(0, 100) || undefined,
    type: pick(sp.get("type"), ASSET_TYPES),
    currency: pick(sp.get("currency"), CURRENCIES),
    sort: pick(sp.get("sort"), HOLDING_SORTS) ?? "value",
    dir: sp.get("dir") === "asc" ? ("asc" as const) : ("desc" as const)
  };

  const page = Math.max((Number(sp.get("page")) || 1) - 1, 0);

  return {
    holdings: await getHoldings(locals.user.id, { ...query, page }),
    available: await getAvailableAssets(locals.user.id),
    page,
    query
  };
};
