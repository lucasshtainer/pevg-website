"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, api } from "./client";
import { buttons } from "./styles";

/** Hides something on the site with one click, or shows it again. Events are published and unpublished the same way. */
export function ToggleButton({ collection, id, name, visible, here = false, onDone }: { collection: string; id: string; name: string; visible: boolean; /** For the page or section being edited, not a row in a list. */ here?: boolean; onDone?: (text: string, bad?: boolean) => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const event = collection === "events";
  const say = (text: string, bad = false) => (onDone ? onDone(text, bad) : setError(bad ? text : ""));
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className={`${buttons.plain} min-w-20`}
        aria-label={event ? `${visible ? "Unpublish" : "Publish"} ${name}` : `${visible ? "Hide" : "Show"} ${name} on the site`}
        onClick={async () => {
          setBusy(true);
          try {
            await api(collection, "PATCH", { id, visible: !visible });
            say(visible ? `${name} is now hidden on the site. Nothing was deleted.` : `${name} is on the site again.`);
          } catch (e) {
            say(e instanceof ApiError ? e.message : "This could not be changed. Try again.", true);
          } finally {
            setBusy(false);
          }
          router.refresh();
        }}
      >
        {event ? (visible ? "Unpublish" : "Publish") : `${visible ? "Hide" : "Show"}${here ? (collection === "parts" ? " this section" : " this page") : ""}`}
      </button>
      {error && <span role="alert" className="text-sm font-medium text-danger">{error}</span>}
    </>
  );
}
