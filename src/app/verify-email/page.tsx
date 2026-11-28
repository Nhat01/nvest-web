"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Spinner, btnDark } from "@/components/ui";

function VerifyEmailInner() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<"loading" | "success" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "Link không hợp lệ: thiếu mã xác thực.");
  const started = useRef(false);   // React StrictMode gọi effect hai lần; token chỉ dùng được một lần.

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    api("/api/auth/verify-email", { method: "POST", body: { token } })
      .then(() => setState("success"))
      .catch((e) => {
        setState("error");
        setMessage(e instanceof ApiError ? e.message : "Không kết nối được máy chủ.");
      });
  }, [token]);

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Xác thực email</h1>
        {state === "loading" && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted"><Spinner className="size-4" />Đang xác thực…</p>
        )}
        {state === "success" && (
          <p role="status" className="text-sm leading-relaxed">
            Email đã được xác thực thành công. Bạn có thể đăng nhập để bắt đầu sử dụng Nvest.
          </p>
        )}
        {state === "error" && (
          <div role="alert" className="space-y-2 text-sm">
            <p className="text-danger">{message}</p>
            <p className="text-muted">Link có thể đã hết hạn hoặc đã được dùng. Đăng nhập bằng email chưa xác thực để gửi lại link mới.</p>
          </div>
        )}
        <Link href="/login" className={`${btnDark} w-full`}>Đến trang đăng nhập</Link>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center px-4"><Spinner className="size-6 text-grow" /></main>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
