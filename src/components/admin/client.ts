"use client";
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

export const newId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const QUESTION = "You have changes that are not saved. Leave without saving?";

/** Warns before closing the tab, following a link, or going back while there are unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  const guard = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href], [data-leaves]");
      if (!link || link.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (!window.confirm(QUESTION)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // An extra history entry catches the first press of Back.
    if (!guard.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      guard.current = true;
    }
    const onBack = () => {
      if (window.confirm(QUESTION)) {
        window.removeEventListener("popstate", onBack);
        window.removeEventListener("beforeunload", onUnload);
        window.history.back();
      } else {
        window.history.pushState(window.history.state, "", window.location.href);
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
  }, [dirty]);
}
