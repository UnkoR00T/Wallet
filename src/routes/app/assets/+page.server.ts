import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import { getAssets } from "#lib/app/assets.ts";
import { ASSET_SORTS, ASSET_TYPES, CURRENCIES } from "#lib/domain/assets.ts";

const pick = <T extends string>(value: string | null, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : undefined;

export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.user) redirect(303, "/auth/login");

  const sp = url.searchParams;

  const query = {
    search: sp.get("q")?.trim().slice(0, 100) || undefined,
    type: pick(sp.get("type"), ASSET_TYPES),
    currency: pick(sp.get("currency"), CURRENCIES),
    sort: pick(sp.get("sort"), ASSET_SORTS) ?? "symbol",
    dir: sp.get("dir") === "desc" ? ("desc" as const) : ("asc" as const)
  };

  // URL page is 1-based, the query is 0-based
  const page = Math.max((Number(sp.get("page")) || 1) - 1, 0);

  return { assets: await getAssets({ ...query, page }), page, query };
};
