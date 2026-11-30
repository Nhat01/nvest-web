import React from "react";
import { cn } from "@/lib/utils";

export function Logo({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {/* Logo Icon */}
      <div className="relative size-9 shrink-0 overflow-hidden rounded-xl bg-primary shadow-lg shadow-primary/20">
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="size-full p-1.5"
        >
          <path
            d="M12 28V12L18 12L24 22V12L28 12V28L22 28L16 18V28L12 28Z"
            fill="white"
          />
        </svg>
        {/* Accent growth line */}
        <div className="absolute bottom-1 right-1 size-2 rounded-full bg-emerald-400 animate-pulse border-2 border-primary" />
      </div>

      {!iconOnly && (
        <div className="flex flex-col leading-none">
          <span className="text-lg font-black tracking-tighter text-slate-900">
            NVEST
          </span>
          <span className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] ml-0.5">
            Platform
          </span>
        </div>
      )}
    </div>
  );
}
