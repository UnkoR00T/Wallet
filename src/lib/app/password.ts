import { argon2, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const argon2Async = promisify(argon2);
const PARAMS = { parallelism: 1, tagLength: 32, memory: 19456, passes: 2 };

export async function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  const tag = await argon2Async("argon2id", { message: password, nonce, ...PARAMS });
  return `${nonce.toString("base64")}:${tag.toString("base64")}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [nonceB64, tagB64] = stored.split(":");
  if (!nonceB64 || !tagB64) return false;
  const nonce = Buffer.from(nonceB64, "base64");
  const expected = Buffer.from(tagB64, "base64");
  const actual = await argon2Async("argon2id", { message: password, nonce, ...PARAMS });

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
