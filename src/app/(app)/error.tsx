"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid justify-items-start gap-3">
      <h1 className="page-title">This page didn&apos;t load</h1>
      <p>Something went wrong on our side. Nothing you did was lost.</p>
      <button type="button" className="btn btn--ink" onClick={reset}>Try again</button>
    </div>
  );
}
