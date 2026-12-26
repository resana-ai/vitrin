import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePreview } from "./preview";

const request = vi.fn<typeof fetch>();
const page = { image: "data:image/webp;base64,cGFnZQ==", width: 590, height: 820 };
const current = { pages: [page], count: 1, text: "Current", design: { template: "classic" }, sections: [], can_fit: false };
beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset().mockImplementation(async () => Response.json(current)));
});
afterEach(() => vi.unstubAllGlobals());

it("retains the newest preview even if an older JSON body finishes last", async () => {
  const late = Promise.withResolvers<unknown>();
  const previous = Response.json(current);
  previous.json = () => late.promise;
  request.mockResolvedValueOnce(previous);
  const { result, rerender } = renderHook((revision) => usePreview("resume", "en", revision), { initialProps: 3 });
  await act(async () => {});
  rerender(4);
  await waitFor(() => expect(result.current.state).toBe("ready"));
  expect(request.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  await act(async () => { late.resolve({ ...current, text: "Old" }); });
  expect(result.current.preview?.text).toBe("Current");
});

it.each([
  { text: null }, { count: 0 }, { count: 1, pages: [page, page] }, { count: 1, pages: [] },
  { pages: [{ ...page, width: 0 }] }, { pages: [{ ...page, image: null }] }, { sections: null },
  { sections: [{ name: "skills", title: null }] }, { design: null }, { can_fit: "false" },
])("rejects incomplete page data, allowing a retry for %j", async (patch) => {
  request.mockResolvedValueOnce(Response.json({ ...current, ...patch }));
  const { result } = renderHook(() => usePreview("resume", "en", 3));
  await act(async () => {});
  expect(result.current.state).toBe("failed");
  expect(result.current.preview).toBeNull();
  await act(async () => { result.current.again(); });
  expect(result.current.state).toBe("ready");
  expect(result.current.preview?.text).toBe("Current");
});
