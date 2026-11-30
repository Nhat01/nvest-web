"use client";
import Link from "next/link";
import { btnPrimary } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { Home, SearchX } from "lucide-react";
import { motion } from "framer-motion";

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center bg-slate-50 px-6">
      <div className="text-center space-y-8 max-w-lg w-full">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="flex justify-center"
        >
          <Logo className="h-12 w-auto" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="bg-white rounded-3xl p-10 shadow-xl shadow-slate-200 border border-slate-100 space-y-6"
        >
          <div className="mx-auto size-24 rounded-full bg-blue-50 grid place-items-center mb-4">
            <SearchX className="size-12 text-primary" />
          </div>

          <div className="space-y-2">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">404</h1>
            <h2 className="text-xl font-bold text-slate-800">Trang này không tồn tại</h2>
            <p className="text-slate-500 font-medium leading-relaxed">
              Xin lỗi, đường dẫn bạn đang tìm kiếm không hợp lệ hoặc đã được chuyển sang địa chỉ mới.
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/" className={`${btnPrimary} py-3 px-8 text-base shadow-lg shadow-primary/20`}>
              <Home className="size-5" /> Quay về Trang chủ
            </Link>
          </div>
        </motion.div>

        <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">
          NVest Platform • 2026
        </p>
      </div>
    </main>
  );
}
