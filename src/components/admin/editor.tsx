"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { ApiError, api, newUuid, storeImages, useUnsavedWarning } from "./client";
import { buttons } from "./styles";

type Set<T> = <K extends keyof T>(key: K, value: T[K]) => void;

/** The form shell every edit page uses: keeps the draft, saves it, and reports what happened. */
export function Editor<T extends object>({
  initial,
  path,
  version: loadedVersion,
  backTo,
  part,
  children,
  aside,
}: {
  initial: T;
  path: string;
  /** When this copy was last saved. Lets the server refuse to overwrite newer work. */
  version?: string;
  /** Where to go after a new item is created. */
  backTo?: (value: T) => string;
  /** For a part of the Team page, whose switch is kept apart from this form. */
  part?: { id: string; hidden: boolean };
  children: (value: T, set: Set<T>, errors: Record<string, string>) => ReactNode;
  aside?: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [version, setVersion] = useState(loadedVersion);
  const [createId] = useState(newUuid);
  const stored = useRef(new Map<string, string>());
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);

  const set: Set<T> = (key, next) => {
    setValue((v) => ({ ...v, [key]: next }));
    setState((s) => (s === "saving" ? s : "idle"));
    // Items in a list can move or go, so their old errors would point at the wrong one.
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key && !k.startsWith(`${String(key)}.`))));
  };

  async function save(draft: T) {
    if (state === "saving") return;
    setState("saving");
    setErrors({});
    try {
      const next = await storeImages(draft, stored.current);
      const result = await api<{ version: string }>(path, "PUT", backTo ? { ...next, createId } : { ...next, version });
      setVersion(result.version);
      setSaved(next);
      // Show the stored pictures, unless something was typed while saving.
      setValue((v) => (v === draft ? next : v));
      if (backTo) {
        // Stays in "saving" until the list opens, so a second click cannot add it twice.
        router.replace(backTo(next));
      } else {
        setState("saved");
      }
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof ApiError ? error.message : "This could not be saved. Try again.");
      if (error instanceof ApiError) setErrors(error.fields);
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    }
  }

  // Saving something hidden changes nothing for visitors, so say so and offer the way out.
  const switchKey = "visible" in value ? "visible" : "published" in value ? "published" : null;
  const isHidden = part ? part.hidden : switchKey !== null && (value as Record<string, unknown>)[switchKey] === false;
  const done = state === "saved" && !dirty;
  const show = async () => {
    if (part) {
      try {
        await api("parts", "PATCH", { id: part.id, visible: true });
        router.refresh();
      } catch (error) {
        setState("error");
        setMessage(error instanceof ApiError ? error.message : "This could not be changed. Try again.");
      }
      return;
    }
    const next = { ...value, [switchKey!]: true };
    setValue(next);
    void save(next);
  };

  return (
    <form ref={form} onSubmit={(e) => { e.preventDefault(); void save(value); }} noValidate>
      <div className="max-w-2xl space-y-6">{children(value, set, errors)}</div>
      <div className="sticky bottom-0 z-20 mt-10 flex min-h-20 flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-white py-3">
        <button type="submit" className={buttons.main} disabled={state === "saving" || (!dirty && !backTo)}>
          {state === "saving" ? "Saving" : "Save changes"}
        </button>
        {aside}
        <p role="status" className={`text-sm font-medium ${state === "error" ? "text-danger" : "text-muted"}`}>
          {state === "error"
            ? message
            : done
              ? !isHidden
                ? "Saved. The site is up to date."
                : switchKey === "published"
                  ? "Saved as a draft. Visitors cannot see it yet."
                  : "Saved, but hidden. Visitors cannot see it yet."
              : dirty && state !== "saving"
                ? "You have unsaved changes."
                : ""}
        </p>
        {done && isHidden && <button type="button" className={buttons.plain} onClick={show}>{switchKey === "published" ? "Publish now" : "Show it now"}</button>}
      </div>
    </form>
  );
}
