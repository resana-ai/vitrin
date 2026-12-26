import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { expect, it } from "vitest";
import { Field } from "../field";
import { UIProvider } from "../provider";

it("resolves a streamed control before assigning its label and description", async () => {
  // Next can hand a client field a pending child even when its JSX declares a single control.
  const control = Promise.resolve(<select id="duration" />) as unknown as ReactElement<{ id?: string }>;
  render(
    <UIProvider locale="en">
      <Suspense fallback={null}>
        <Field label="Length" hint="Minutes">
          {control}
        </Field>
      </Suspense>
    </UIProvider>,
  );
  const select = await screen.findByRole("combobox", { name: "Length" });
  expect(select).toHaveAttribute("id", "duration");
  expect(select).toHaveAccessibleDescription("Minutes");
});
