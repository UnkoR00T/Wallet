import type { PageServerLoad } from "./$types";
import { getBiggestAssets } from "#lib/app/assets.ts";
import { getTotalHoldingsValue } from "#lib/app/holdings.ts";
import { redirect } from "@sveltejs/kit";

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.user) redirect(303, "/auth/login");

  const [assets, totalHoldings] = await Promise.all([
    getBiggestAssets(locals.user.id),
    getTotalHoldingsValue(locals.user.id)
  ]);

  return { assets, totalHoldings };
};
