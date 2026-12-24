/** A one-record lookahead prevents empty next pages without fetching all rows. */
export function historyWindow(value?: string) {
  const candidate = Number(value);
  const offset = Number.isSafeInteger(candidate) && candidate >= 0 && candidate <= 100_000 && candidate % 50 === 0 ? candidate : 0;
  return {
    query: { limit: 51, offset },
    read<T>(rows: T[]) {
      return {
        items: rows.slice(0, 50),
        next: rows.length > 50 && offset < 100_000 ? String(offset + 50) : null,
      };
    },
  };
}
