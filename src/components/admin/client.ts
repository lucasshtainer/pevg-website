"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Calls the admin API and turns every failure into a message a person can act on. */
export async function api<T = unknown>(path: string, method: string, body?: unknown): Promise<T> {
  const raw = body instanceof Blob;
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": raw ? "application/octet-stream" : "application/json" },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Could not reach the site. Check your connection and try again.", 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error ?? "Something went wrong. Try again.", response.status, data.fields);
  return data as T;
}

/** Pictures chosen but not saved yet live at a blob: address. This stores them and returns the final address. */
export async function storeImage(url: string): Promise<string> {
  if (!url.startsWith("blob:")) return url;
  const blob = await (await fetch(url)).blob();
  return (await api<{ url: string }>("upload", "POST", blob)).url;
}

/** Stores every new picture found anywhere in a form. "stored" remembers finished ones, so a retry does not upload twice. */
export async function storeImages<T>(value: T, stored: Map<string, string>): Promise<T> {
  if (typeof value === "string") {
    if (!value.startsWith("blob:")) return value;
    if (!stored.has(value)) stored.set(value, await storeImage(value));
    return stored.get(value) as T;
  }
  if (Array.isArray(value)) {
    const next = [];
    for (const item of value) next.push(await storeImages(item, stored));
    return next as T;
  }
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) next[key] = await storeImages(item, stored);
    return next as T;
  }
  return value;
}

export const newId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** crypto.randomUUID is missing when the site is opened over plain http, such as from a phone on the same network. */
export function newUuid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

const QUESTION = "You have changes that are not saved. Leave without saving?";

/** Warns before closing the tab, following a link, or going back while there are unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  const router = useRouter();
  const isDirty = useRef(dirty);
  // True while an extra history entry for this page is in place. It catches the first press of Back.
  const guarded = useRef(false);

  useEffect(() => {
    isDirty.current = dirty;
    if (dirty && !guarded.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      guarded.current = true;
    }
  }, [dirty]);

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (isDirty.current) e.preventDefault();
    };
    const onBack = () => {
      if (!guarded.current) return;
      if (isDirty.current && !window.confirm(QUESTION)) {
        window.history.pushState(window.history.state, "", window.location.href);
        return;
      }
      // Back only used up the extra entry, so go one further to really leave.
      guarded.current = false;
      isDirty.current = false;
      window.history.back();
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href], [data-leaves]");
      if (!link || link.hasAttribute("data-stays") || link.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const stop = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      if (isDirty.current && !window.confirm(QUESTION)) return stop();
      const href = link.getAttribute("href");
      if (guarded.current && href) {
        // Replace the extra entry, so Back does not show this page twice.
        stop();
        guarded.current = false;
        router.replace(href);
      }
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("popstate", onBack);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("popstate", onBack);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);
}
