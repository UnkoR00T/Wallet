import { verifyJwt } from "#lib/app/jwt.ts";
import type { Handle } from "@sveltejs/kit/hooks";

export const handle: Handle = async ({ event, resolve }) => {
  const token = event.cookies.get("session");
  const payload = token ? await verifyJwt(token) : null;

  event.locals.user = payload?.sub ? { id: payload.sub } : null;

  return resolve(event);
};
