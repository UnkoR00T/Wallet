import { jwtVerify, SignJWT } from 'jose';
import { JWT_SECRET } from "$app/env/private";

const secret = new TextEncoder().encode(JWT_SECRET);
const ISSUER = "unkor00t.com";
const AUDIENCE = "unkor00t.com";
export async function createJwt(userId: string): Promise<string> {
  return await new SignJWT({ /* extra claims, e.g. role: "user" */ })
    .setProtectedHeader({ alg: "HS512" })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyJwt(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS512']
    });
    return payload;
  } catch {
    return null;
  }
}
