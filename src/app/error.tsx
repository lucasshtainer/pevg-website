"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap flex min-h-dvh flex-col items-start justify-center gap-5">
      <h1 className="title-lg">This page could not load</h1>
      <p>The site had a problem. Try again in a moment.</p>
      <button type="button" onClick={reset} className="min-h-12 bg-navy px-5 font-medium text-white hover:bg-mid">Try again</button>
    </main>
  );
}
