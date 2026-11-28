"use client";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";

/** Thanh chạy mảnh ở đầu trang khi tải dữ liệu lần đầu hoặc đang gửi thao tác. Tải nền (chuông thông báo) không làm nó nháy. */
export function TopProgress() {
  const busy = useIsFetching({ predicate: (q) => q.state.data === undefined }) + useIsMutating();
  return (
    <div aria-hidden="true" className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden transition-opacity ${busy ? "opacity-100" : "opacity-0"}`}>
      <div className="h-full w-1/3 animate-[slide_1s_ease-in-out_infinite] bg-grow" />
    </div>
  );
}
