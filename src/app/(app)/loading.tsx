export default function Loading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Đang tải">
      <div className="h-4 w-40 rounded bg-line" /><div className="h-10 w-72 rounded bg-line" />
      <div className="h-2 rounded-full bg-line" /><div className="h-32 rounded-xl bg-line" />
    </div>
  );
}
