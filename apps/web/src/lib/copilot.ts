import "server-only";

/** Only an explicit public Copilot endpoint enables handoffs in a connected deployment. */
export function copilotUrl(): string | null {
  const raw = process.env.RESANA_COPILOT_URL;
  if (!raw || !/^https?:\/\//.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.search || url.hash || !/\/copilot\/?$/.test(url.pathname)) {
      return null;
    }
    return url.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** Match the active workspace against this session's memberships. Core checks again on arrival. */
export function copilotContext(
  org: string | null | undefined,
  memberships: readonly (string | { id: string })[] | undefined,
) {
  const url = copilotUrl();
  if (!url || !org || !/^org_[A-Za-z0-9_-]{1,60}$/.test(org) || !Array.isArray(memberships)) return null;
  if (!memberships.some((member) => (typeof member === "string" ? member : member?.id) === org)) return null;
  return { url, org };
}
