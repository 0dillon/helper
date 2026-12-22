import Link from "next/link";

export default function NotFound() {
  return (
    <main className="on-danfo grid min-h-[60dvh] content-center justify-items-center gap-3 p-6 text-center">
      <h1 className="page-title">We couldn&apos;t find that page</h1>
      <p>It may have been closed, removed, or is no longer shared with you.</p>
      <Link className="btn btn--ink" href="/discover">Go to requests</Link>
    </main>
  );
}
