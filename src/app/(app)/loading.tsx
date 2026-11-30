import { PageSkeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto py-4">
      <PageSkeleton />
    </div>
  );
}
