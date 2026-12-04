import { loginUser, registerUser } from "#lib/app/user.ts";
import { AppError } from "#lib/domain/error.ts";
import { form, getRequestEvent } from "$app/server";
import { fail, invalid, redirect } from "@sveltejs/kit";
import * as v from 'valibot';

export const login = form(
  v.object({
    email: v.pipe(v.string(), v.nonEmpty(), v.rfcEmail()),
    password: v.pipe(v.string(), v.minLength(8))
  }),
  async ({ email, password }, issue) => {
    let token: string;
    try {
      token = await loginUser(email, password);
    } catch (e) {
      if (e instanceof AppError && e.code === "EMAIL_TAKEN") {
        invalid(issue.email(e.message));
      }
      throw e;
    }

    getRequestEvent().cookies.set("session", token, {
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7
    });

    redirect(303, "/app");
  }
);
