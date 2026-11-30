"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

export function TopProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);

  const isFetching = useIsFetching({ predicate: (q) => q.state.data === undefined });
  const isMutating = useIsMutating();
  const isBusy = isFetching > 0 || isMutating > 0;

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, [pathname, searchParams]);

  const active = loading || isBusy;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden transition-all duration-300 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-full bg-primary animate-[slide_0.8s_ease-in-out_infinite] shadow-sm shadow-primary/50" />
    </div>
  );
}
