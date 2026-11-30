"use client";
import Link from "next/link";
import { TableSkeleton, Chip, btnPrimary, card, Bar } from "@/components/ui";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { daysBetween, formatDate, formatVnd, todayVn } from "@/lib/format";
import { statusLabel } from "@/lib/labels";
import type { SavingsAccount } from "@/lib/types";
import { PlusCircle, PiggyBank, Calendar, Percent, ArrowRight, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function SavingsList() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["savings"],
    queryFn: () => api<SavingsAccount[]>("/api/savings"),
  });

  const today = todayVn();
  const activeAccounts = data?.filter((a) => a.status === "ACTIVE") ?? [];
  const pastAccounts = data?.filter((a) => a.status !== "ACTIVE") ?? [];

  const getStatusTone = (status: string) => {
    switch (status) {
      case "ACTIVE": return "ok";
      case "MATURED": return "primary";
      case "CLOSED_EARLY": return "wait";
      default: return "neutral";
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Danh mục Tiết kiệm</h1>
          <p className="text-sm text-slate-500 font-medium">Quản lý và theo dõi tất cả các khoản gửi tiết kiệm của bạn</p>
        </div>
        <Link href="/savings/new" className={btnPrimary}>
          <PlusCircle className="size-4" /> Mở gói tiết kiệm mới
        </Link>
      </div>

      {/* Loading & Error States */}
      {isPending && <TableSkeleton rows={4} />}
      {isError && (
        <div role="alert" className="rounded-2xl bg-red-50 border border-red-100 p-6 text-center text-red-700 font-medium">
          Không tải được danh sách gói tiết kiệm. Vui lòng tải lại trang.
        </div>
      )}

      {/* Empty State */}
      {data?.length === 0 && (
        <div className={`${card} text-center py-16`}>
          <div className="mx-auto size-16 rounded-full bg-blue-50 grid place-items-center mb-4 text-primary">
            <PiggyBank className="size-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">Chưa có khoản tiết kiệm nào</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
            Bắt đầu tích lũy ngay hôm nay với lãi suất hấp dẫn lên đến 6.8%/năm và nhận lãi mỗi ngày.
          </p>
          <Link href="/savings/new" className={btnPrimary}>Mở gói đầu tiên ngay</Link>
        </div>
      )}

      {/* Active Accounts Grid */}
      {activeAccounts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-lg font-bold text-slate-900">Đang sinh lời ({activeAccounts.length})</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {activeAccounts.map((a, idx) => {
              const progressDays = Math.min(a.termDays, Math.max(0, daysBetween(a.startDate, today)));
              const progressPct = (progressDays / a.termDays) * 100;

              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Link href={`/savings/${a.id}`} className={`${card} block h-full flex flex-col justify-between group hover:border-primary/50 relative overflow-hidden`}>
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-4">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Chu kỳ {a.cycleNo}</span>
                          <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors">{a.productName}</h3>
                        </div>
                        <Chip tone={getStatusTone(a.status)}>{statusLabel[a.status]}</Chip>
                      </div>

                      <div className="mb-6">
                        <p className="text-xs font-medium text-slate-500 mb-1">Số tiền gốc</p>
                        <p className="num text-3xl font-black text-slate-900 tracking-tight">{formatVnd(a.principal)}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-500">Tiến độ kỳ hạn</span>
                          <span className="text-slate-900">{progressDays} / {a.termDays} ngày</span>
                        </div>
                        <Bar pct={progressPct} h="h-2" color="bg-emerald-500" />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                          <Percent className="size-3.5 text-emerald-600" />
                          <span>Lãi: <b className="text-emerald-600">{a.annualRatePercent}%</b></span>
                        </div>
                        <div className="flex items-center justify-end gap-1.5 text-slate-600 font-medium">
                          <Calendar className="size-3.5 text-slate-400" />
                          <span>{formatDate(a.maturityDate)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Hover indicator */}
                    <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 transition-opacity text-primary">
                      <ArrowRight className="size-4" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Past/Closed Accounts Section */}
      {pastAccounts.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="text-lg font-bold text-slate-700">Lịch sử đã tất toán ({pastAccounts.length})</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pastAccounts.map((a) => (
              <Link
                key={a.id}
                href={`/savings/${a.id}`}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/60 p-4 hover:bg-white transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="size-10 rounded-xl bg-slate-100 grid place-items-center text-slate-400 group-hover:text-slate-600">
                    <TrendingUp className="size-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700">{a.productName}</span>
                      <Chip tone={getStatusTone(a.status)} className="text-[10px]">{statusLabel[a.status]}</Chip>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{formatDate(a.startDate)} → {formatDate(a.maturityDate)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="num font-bold text-slate-900">{formatVnd(a.principal)}</p>
                  <p className="text-xs font-medium text-slate-400">{a.annualRatePercent}%/năm</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
