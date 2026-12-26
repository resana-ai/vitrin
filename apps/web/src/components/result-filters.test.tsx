import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ResultFilters } from "./result-filters";

afterEach(cleanup);

const rows = [
  { text: "کارشناس یک", amount: 45, facets: [["Alpha", "Beta"], "Selected"] },
  { text: "کارشناس دو", amount: 30, facets: [["Beta"], "Selected"] },
  { text: "کارشناس سه", amount: 60, facets: [["Alpha"], "New"] },
];
const names = ["First", "Second", "Third"];
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it("combines facets with localized numeric limits, supports ordering, and resets", () => {
  render(
    <ResultFilters fa={false} title="Browse" search="Query" labels={["Type", "State"]} rows={rows}
      maximum="Limit" order={["Low", "High"]}>
      {names.map(name => <li key={name}>{name}</li>)}
    </ResultFilters>,
  );
  change("Type", "Beta");
  change("State", "Selected");
  change("Sort by", "asc");
  expect(screen.getAllByRole("listitem").map(node => node.textContent)).toEqual(["Second", "First"]);
  change("Limit", "۳۰");
  expect(screen.queryByText("First")).toBeNull();
  expect(screen.getByText("1 of 3 on this page")).toBeTruthy();
  change("Limit", "۲۹");
  expect(screen.queryByRole("listitem")).toBeNull();
  expect(screen.getByText(/No matches/)).toBeTruthy();
  change("Limit", "-1");
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
  expect(screen.getAllByRole("listitem").map(node => node.textContent)).toEqual(names);
});

it("normalizes Arabic and Persian letters and matches a second search term", () => {
  render(
    <ResultFilters fa title="جست‌وجو" search="نام" labels={["نوع", "وضعیت"]} rows={rows}>
      {names.map(name => <li key={name}>{name}</li>)}
    </ResultFilters>,
  );
  change("نام", "يك Beta");
  expect(screen.getAllByRole("listitem").map(node => node.textContent)).toEqual(["First"]);
  expect(screen.getByText("۱ از ۳ مورد این صفحه")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "پاک کردن فیلترها" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
});

it("matches any check in a package while respecting the fee ceiling", () => {
  render(
    <ResultFilters fa={false} title="Packages" layout="grid" labels={["Check"]} maximum="Fee"
      rows={[
        { text: "Bundle", facets: [["Identity", "Reference"]], amount: 125000 },
        { text: "Basic", facets: [["Identity"]], amount: 0 },
      ]}>
      {[<li key="bundle">Bundle</li>, <li key="basic">Basic</li>]}
    </ResultFilters>,
  );
  change("Check", "Reference");
  change("Fee", "۱۲۵٬۰۰۰");
  expect(screen.getByRole("listitem").textContent).toBe("Bundle");
  change("Fee", "0");
  expect(screen.queryByRole("listitem")).toBeNull();
  change("Check", "Identity");
  expect(screen.getByRole("listitem").textContent).toBe("Basic");
});
