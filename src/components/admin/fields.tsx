"use client";
import { useId, type ReactNode } from "react";

const box =
  "mt-1.5 block w-full rounded-sm border border-[#8593a6] bg-white px-3 py-2.5 text-base text-navy placeholder:text-[#64748b] aria-invalid:border-danger";

type Common = { label: string; hint?: string; error?: string; required?: boolean };

function Wrap({ id, label, hint, error, required, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium text-navy">
        {label}
        {!required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="mt-0.5 text-sm text-muted">{hint}</p>}
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

const describe = (id: string, hint?: string, error?: string) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

export function TextField({
  value,
  onChange,
  type = "text",
  max,
  placeholder,
  autoComplete = "off",
  ...rest
}: Common & {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  max?: number;
  placeholder?: string;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <Wrap id={id} {...rest}>
      <input
        id={id}
        type={type}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!rest.error}
        aria-describedby={describe(id, rest.hint, rest.error)}
        className={box}
      />
    </Wrap>
  );
}

export function LongField({
  value,
  onChange,
  rows = 4,
  max,
  ...rest
}: Common & { value: string; onChange: (v: string) => void; rows?: number; max: number }) {
  const id = useId();
  return (
    <Wrap id={id} {...rest}>
      <textarea
        id={id}
        value={value}
        rows={rows}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!rest.error}
        aria-describedby={describe(id, rest.hint, rest.error)}
        className={box}
      />
      {value.length > max * 0.8 && (
        <p className="mt-1 text-sm text-muted">
          {max - value.length} characters left
        </p>
      )}
    </Wrap>
  );
}

export function Check({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-navy"
      />
      <span>
        <span className="font-medium text-navy">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="text-xl font-medium text-navy">{title}</h2>
      {hint && <p className="mt-1 text-muted">{hint}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export const buttons = {
  main: "inline-flex min-h-11 items-center justify-center rounded-sm bg-navy px-5 font-medium text-white hover:bg-mid disabled:cursor-not-allowed disabled:bg-[#5b6b80]",
  plain:
    "inline-flex min-h-11 items-center justify-center rounded-sm border border-[#8593a6] bg-white px-4 font-medium text-navy hover:border-navy disabled:cursor-not-allowed disabled:text-[#64748b]",
  danger:
    "inline-flex min-h-11 items-center justify-center rounded-sm border border-danger bg-white px-4 font-medium text-danger hover:bg-danger hover:text-white disabled:opacity-60",
};
