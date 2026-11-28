"use client";
import { btnLight } from "@/components/ui";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border border-danger bg-surface p-8 text-center">
      <p className="text-lg font-semibold">Có lỗi khi hiển thị trang này</p>
      <p className="my-2 text-sm text-muted">Dữ liệu của bạn không bị ảnh hưởng. Hãy thử lại.</p>
      <button onClick={reset} className={btnLight}>Thử lại</button>
    </div>
  );
}
