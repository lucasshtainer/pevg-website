"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { ApiError, api, newUuid, storeImage, useUnsavedWarning } from "./client";
import { buttons } from "./fields";

type Set<T> = <K extends keyof T>(key: K, value: T[K]) => void;

/** The form shell every edit page uses: keeps the draft, saves it, and reports what happened. */
export function Editor<T extends object>({
  initial,
  path,
  version: loadedVersion,
  imageKey,
  backTo,
  children,
  aside,
}: {
  initial: T;
  path: string;
  /** When this copy was last saved. Lets the server refuse to overwrite newer work. */
  version?: string;
  /** The field that holds a picture, if there is one. */
  imageKey?: keyof T & string;
  /** Where to go after a new item is created. */
  backTo?: (value: T) => string;
  children: (value: T, set: Set<T>, errors: Record<string, string>) => ReactNode;
  aside?: ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [version, setVersion] = useState(loadedVersion);
  const [createId] = useState(newUuid);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  useUnsavedWarning(dirty);

  const set: Set<T> = (key, next) => {
    setValue((v) => ({ ...v, [key]: next }));
    setState((s) => (s === "saving" ? s : "idle"));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "saving") return;
    setState("saving");
    setErrors({});
    try {
      let next = value;
      if (imageKey) {
        const url = await storeImage(String(value[imageKey]));
        next = { ...value, [imageKey]: url };
        // Keep the stored address, so trying again after an error does not upload twice.
        setValue((v) => (v[imageKey] === value[imageKey] ? { ...v, [imageKey]: url } : v));
      }
      const result = await api<{ version: string }>(path, "PUT", backTo ? { ...next, createId } : { ...next, version });
      setVersion(result.version);
      setSaved(next);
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

  return (
    <form ref={form} onSubmit={submit} noValidate>
      <div className="max-w-2xl space-y-6">{children(value, set, errors)}</div>
      <div className="sticky bottom-0 z-20 mt-10 flex min-h-20 flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-white py-3">
        <button type="submit" className={buttons.main} disabled={state === "saving" || (!dirty && !backTo)}>
          {state === "saving" ? "Saving" : "Save changes"}
        </button>
        {aside}
        <p role="status" className={`text-sm font-medium ${state === "error" ? "text-danger" : "text-muted"}`}>
          {state === "error"
            ? message
            : state === "saved" && !dirty
              ? "Saved. The site is up to date."
              : dirty && state !== "saving"
                ? "You have unsaved changes."
                : ""}
        </p>
      </div>
    </form>
  );
}
