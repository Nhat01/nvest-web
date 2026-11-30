"use client";
import { btnPrimary, btnLight } from "@/components/ui";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] grid place-items-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        role="alert"
        className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-xl shadow-red-100/30 space-y-6"
      >
        <div className="mx-auto size-16 rounded-full bg-red-50 grid place-items-center text-red-500">
          <AlertTriangle className="size-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900">Đã có sự cố xảy ra!</h2>
          <p className="text-sm text-slate-500 font-medium leading-relaxed">
            Rất tiếc, hệ thống gặp lỗi khi xử lý yêu cầu của bạn. Dữ liệu tài sản của bạn vẫn được bảo vệ an toàn.
          </p>
          {error.message && (
            <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs font-mono text-slate-500 border border-slate-100 break-words">
              {error.message}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={reset}
            className={`${btnPrimary} flex-1 py-3 shadow-md shadow-primary/15`}
          >
            <RefreshCw className="size-4" /> Thử lại
          </button>
          <Link href="/" className={`${btnLight} flex-1 py-3`}>
            <Home className="size-4" /> Trang chủ
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
