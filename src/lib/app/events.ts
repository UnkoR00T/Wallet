import { createHash } from "node:crypto";
import { events } from "#lib/server/db/schema.ts";
import type { db } from "../server/db";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const logEvent = async (
  tx: Tx,
  e: {
    type: "CREATE" | "UPDATE" | "DELETE" | "BUY" | "SELL";
    target_id: string;
    user_id: string;
    payload: unknown;
  }
) => {
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([e.type, e.target_id, e.payload]))
    .digest("hex");

  await tx.insert(events).values({ ...e, fingerprint });
};
