import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const findResumes = vi.hoisted(() => vi.fn());
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/lib/mutations", () => ({ findResumes }));

import { ResumeField } from "./resume-field";

const options = [
  { value: "a", label: "Newest" },
  { value: "b", label: "Second" },
];
const field = () => screen.getByRole<HTMLSelectElement>("combobox");

afterEach(cleanup);
beforeEach(() => findResumes.mockReset());

it("is a plain list while all résumés are in it", () => {
  render(<ResumeField name="resume_id" label="Résumé" resumes={{ options, total: 2 }} defaultValue="b" />);
  expect(field().value).toBe("b");
  expect(screen.queryByRole("searchbox")).toBeNull();
});

it("searches over all of them when there are more, and keeps the choice when nothing is found", async () => {
  findResumes.mockResolvedValueOnce({ ok: true, data: [{ value: "z", label: "Oldest" }] });
  const changed = vi.fn();
  render(<ResumeField name="resume_id" label="Résumé" kind="master" resumes={{ options, total: 1000 }} onValueChange={changed} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "old" } });
  await waitFor(() => expect(field().value).toBe("z"));
  expect(findResumes).toHaveBeenCalledExactlyOnceWith("old", "master");
  expect(changed).toHaveBeenLastCalledWith("z");
  findResumes.mockResolvedValueOnce({ ok: true, data: [] });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "nothing" } });
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("none"));
  expect(field().value).toBe("z");
});
