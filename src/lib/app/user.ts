import { AppError, type Error } from "#lib/domain/error.ts";
import { user } from "#lib/server/db/schema.ts";
import { eq } from "drizzle-orm";
import { db } from "../server/db";
import { createJwt } from "./jwt";
import { hashPassword, verifyPassword } from "./password";
import * as jose from 'jose'
import { id } from "vite/rolldown/pluginutils";


export const registerUser = async (email: string, password: string): Promise<string> => {
  const hash = await hashPassword(password);

  const res = await db
    .insert(user)
    .values({ email: email.toLowerCase(), password: hash })
    .onConflictDoNothing()
    .returning({ insertedId: user.id });

  if (res.length === 0) throw new AppError("EMAIL_TAKEN", "Email already registered");

  return await createJwt(String(res[0].insertedId));
};

export const loginUser = async (email: string, password: string): Promise<string> => {
  const hash = await db.select({ password: user.password, id: user.id }).from(user).where(eq(user.email, email)).execute();
  if (hash.length === 0) throw new AppError("INVALID_CREDENTIALS", "Email not fount");
  const res = hash[0];
  const check = await verifyPassword(password, res.password);
  if (check) return await createJwt(String(res.id));
  else throw new AppError("INVALID_CREDENTIALS", "Invalid password");
}
