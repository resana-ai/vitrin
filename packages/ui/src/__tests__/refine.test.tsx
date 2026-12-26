import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { diffWords, parseRefine, RefineFor } from "../refine";

function answer(body: unknown, ok = true) {
  const mock = vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 503 }));
  vi.stubGlobal("fetch", mock);
  return mock;
}

function form() {
  render(
    <form>
      <textarea name="about" defaultValue="i work in shop" />
      <RefineFor target="about" product="vitrin" surface="resume.summary" locale="en" />
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Refine with AI" }));
  return document.querySelector("textarea") as HTMLTextAreaElement;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("diffWords", () => {
  it("rebuilds both texts from its parts", () => {
    const before = "I led a small team";
    const after = "I led and trained a team";
    const parts = diffWords(before, after) ?? [];
    const join = (skip: string) => parts.filter((part) => part.kind !== skip).map((part) => part.text).join("");
    expect(join("add")).toBe(before);
    expect(join("drop")).toBe(after);
  });
  it("gives up on very long texts", () => {
    expect(diffWords("a ".repeat(2000), "b")).toBeNull();
  });
});

describe("parseRefine", () => {
  it("never reads a broken answer as a proposal", () => {
    for (const data of [null, "x", {}, { status: "ok" }, { status: "ok", proposal: " " }, { status: "refused", proposal: "x" }])
      expect(parseRefine(data).proposal).toBeNull();
  });
});

describe("RefineFor", () => {
  it("changes the field only after the person accepts, and can bring the old text back", async () => {
    const mock = answer({ status: "ok", proposal: "I work in a shop", notes: ["Fixed grammar"], missing: [] });
    const field = form();
    fireEvent.click(screen.getByRole("button", { name: "Clearer" }));
    const accept = await screen.findByRole("button", { name: "Use this text" });
    expect(field.value).toBe("i work in shop");
    expect(screen.getByText("Fixed grammar")).toBeTruthy();
    expect(String(mock.mock.calls[0]?.at(0))).toBe("/api/copilot/refine");
    fireEvent.click(accept);
    expect(field.value).toBe("I work in a shop");
    fireEvent.click(screen.getByRole("button", { name: "Bring back my text" }));
    expect(field.value).toBe("i work in shop");
  });
  it("says so when AI does not answer", async () => {
    answer({}, false);
    const field = form();
    fireEvent.click(screen.getByRole("button", { name: "Shorter" }));
    await waitFor(() => expect(screen.getByText(/did not answer in time/)).toBeTruthy());
    expect(field.value).toBe("i work in shop");
  });
  it("asks for a text first", () => {
    const mock = answer({});
    const field = form();
    field.value = " ";
    fireEvent.click(screen.getByRole("button", { name: "Clearer" }));
    expect(screen.getByText(/Write something first/)).toBeTruthy();
    expect(mock).not.toHaveBeenCalled();
  });
});
