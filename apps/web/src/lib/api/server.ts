import "server-only";
import { notFound, redirect } from "next/navigation";
import { isProblem, type Problem } from "./client";

/** An API answer the page cannot show (5xx, 403…); error.tsx renders it with its trace id. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem?: Problem;

  constructor(status: number, problem?: Problem) {
    super(problem?.title ?? `API request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }
}

export interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

/** The body of a successful call; a gone session signs in again, a missing resource is a 404. */
export function unwrap<T>({ data, error, response }: ApiResult<T>): T {
  if (response.status === 401) redirect("/api/auth/login");
  if (response.status === 404) notFound();
  if (!response.ok || data === undefined) throw new ApiError(response.status, isProblem(error) ? error : undefined);
  return data;
}

/** Like {@link unwrap}, but a 403 or 404 becomes null so a page can hide what the caller may not see. */
export function optional<T>(result: ApiResult<T>): T | null {
  if (result.response.status === 403 || result.response.status === 404) return null;
  return unwrap(result);
}
