/** What a server action returns to the form that called it (safe to import on the client). */
export type ActionResult<T = unknown> =
  | { ok: true; data?: T; message?: string }
  | {
      ok: false;
      error: {
        status: number;
        title: string;
        detail?: string | null;
        code?: string;
        /** Field name → message, from the API's 422 `errors` (last element of each `loc`). */
        fields?: Record<string, string>;
      };
    };

export type FormAction<T = unknown> = (form: FormData) => Promise<ActionResult<T>>;
