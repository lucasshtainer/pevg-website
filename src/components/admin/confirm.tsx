"use client";
import { useRef, useState } from "react";
import { ApiError, api } from "./client";
import { buttons } from "./styles";

export function DeleteButton({ path, name, quiet = false, onDeleted }: { path: string; name: string; quiet?: boolean; onDeleted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    try {
      await api(path, "DELETE");
      dialog.current?.close();
      onDeleted();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not delete this. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={quiet ? buttons.quiet : buttons.danger} onClick={() => dialog.current?.showModal()} aria-label={`Delete ${name}`}>
        Delete
      </button>
      <dialog ref={dialog} className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-sm bg-white p-6 text-ink backdrop:bg-navy/60">
        <h2 className="text-xl font-medium break-words text-navy">Delete {name}?</h2>
        <p className="mt-2">It will be removed from the site right away. This cannot be undone.</p>
        {error && <p role="alert" className="mt-3 font-medium text-danger">{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className={buttons.plain} onClick={() => dialog.current?.close()} autoFocus>
            Keep it
          </button>
          <button type="button" className={buttons.danger} onClick={run} disabled={busy}>
            {busy ? "Deleting" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
