export default function Loading() {
  return (
    <div role="status" className="mx-auto grid max-w-md gap-3">
      <span className="visually-hidden">Loading</span>
      <div className="h-8 w-1/2 rounded-card bg-paper-3" />
      <div className="h-64 rounded-card bg-paper-2" />
      <div className="h-12 rounded-card bg-paper-2" />
    </div>
  );
}
