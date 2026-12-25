import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { api } from "./api/client";
import { SESSION_COOKIE } from "./constants";

/** The signed-in person with their workspaces, or null if nobody is signed in or the session is gone. */
export const getMe = cache(async () => {
  if (!(await cookies()).has(SESSION_COOKIE)) return null;
  const { data, response } = await (await api()).GET("/v1/me");
  if (response.status === 401) return null;
  if (!data) throw new Error(`Could not load the current person (${response.status})`);
  return data;
});

export type Me = NonNullable<Awaited<ReturnType<typeof getMe>>>;
