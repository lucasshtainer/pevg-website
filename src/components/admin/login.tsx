"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import logo from "@/assets/logo-small.webp";
import { ApiError, api } from "./client";
import { TextField } from "./fields";
import { buttons } from "./styles";

export function Login() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("login", "POST", { password });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not log in. Try again.");
      setPassword("");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-columbia p-5">
      <form onSubmit={submit} className="w-full max-w-sm bg-white p-7 sm:p-9" method="post">
        {/* eslint-disable-next-line @next/next/no-img-element -- already small, and needed at once */}
        <img src={logo.src} alt="PEVG" width={logo.width} height={logo.height} className="h-20 w-auto" />
        <h1 className="mt-5 mb-5 text-xl font-medium text-navy">Admin</h1>
        <TextField label="Password" required type="password" autoComplete="current-password" value={password} onChange={setPassword} error={error} />
        <button type="submit" disabled={busy || !password} className={`${buttons.main} mt-5 w-full`}>
          {busy ? "Checking" : "Log in"}
        </button>
        <p role="alert" className="sr-only">{error}</p>
      </form>
    </main>
  );
}
