"use client";

import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode, useId } from "react";
import { Label } from "./input";
import { cn } from "./lib/cn";
import { FieldSign } from "./field-sign";
import { useUI } from "./provider";

interface FieldControlProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

export interface FieldProps {
  label: ReactNode;
  /** The words of the label choose a sign; `false` leaves it out. */
  icon?: ReactNode | false;
  /** Help text under the control. */
  hint?: ReactNode;
  /** Error message; marks the control `aria-invalid` and announces it. */
  error?: ReactNode;
  required?: boolean;
  optional?: boolean;
  className?: string;
  /** A single form control; it receives id and aria wiring automatically. */
  children: ReactElement<FieldControlProps>;
}

/** Label + control + hint + error with correct accessibility wiring. */
export function Field({ label, icon, hint, error, required, optional, className, children }: FieldProps) {
  const { t } = useUI();
  const autoId = useId();
  // A form control streamed from a Server Component may arrive as a lazy child.
  // Let React resolve it (or suspend) before cloning it with its accessible name.
  const control = isValidElement(children) ? children : Children.toArray(children)[0];
  if (!isValidElement<FieldControlProps>(control)) throw new TypeError("Field requires one form control");
  const id = control.props.id || autoId;
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [control.props["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="field" className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="flex items-center gap-1.5">
        <FieldSign label={label} icon={icon} />
        {label}
        {required ? (
          <span className="text-danger-fg" aria-hidden>
            *
          </span>
        ) : null}
        {optional ? <span className="text-xs font-normal text-muted">({t("optional")})</span> : null}
      </Label>
      {cloneElement(control, {
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : control.props["aria-invalid"],
        "aria-required": required || control.props["aria-required"],
      })}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger-fg">
          {error}
        </p>
      ) : null}
    </div>
  );
}
