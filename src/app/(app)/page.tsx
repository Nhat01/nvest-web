"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { daysBetween, formatDate, formatDateTime, formatVnd, todayVn } from "@/lib/format";
import { shortOption, optionLabel, paymentStatusLabel } from "@/lib/labels";
import { Bar, Chip, Kpi, Skeleton, TableSkeleton, card, paymentTone, td, th, btnPrimary, btnLight } from "@/components/ui";
import type { Balance, Payment, Product, SavingsAccount, SavingsSummary } from "@/lib/types";
import { Wallet as WalletIcon, TrendingUp, Landmark, Calendar, ChevronRight, PlusCircle, ArrowUpRight, ArrowDownLeft, Vault as PiggyBank } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { AssetChart } from "@/components/AssetChart";

export default function Dashboard() {
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });
  const savings = useQuery({ queryKey: ["savings"], queryFn: () => api<SavingsAccount[]>("/api/savings") });
  const summary = useQuery({ queryKey: ["savings", "summary"], queryFn: () => api<SavingsSummary>("/api/savings/summary") });
  const products = useQuery({ queryKey: ["products"], queryFn: () => api<Product[]>("/api/savings/products") });
  const payments = useQuery({ queryKey: ["payments", 5], queryFn: () => api<Payment[]>("/api/payments?size=5") });

  const today = todayVn();
  const activeAccounts = (savings.data ?? []).filter((a) => a.status === "ACTIVE");
  const nextAccount = [...activeAccounts].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate))[0];
  const s = summary.data;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Error Notifications */}
      {(wallet.isError || summary.isError) && (
        <motion.div variants={itemVariants} role="alert" className="rounded-xl bg-red-50 border border-red-100 p-4 text-sm text-red-700 flex items-center gap-3">
          <span className="text-lg">⚠️</span>
          <p className="font-medium">Một số dữ liệu không thể tải về. Vui lòng làm mới trang.</p>
        </motion.div>
      )}

      {/* Top Section: Wallet & Core KPIs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Wallet Card */}
        <motion.section
          variants={itemVariants}
          className="relative overflow-hidden rounded-3xl bg-slate-900 p-8 text-white shadow-xl shadow-slate-200 lg:col-span-5"
        >
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <div className="rounded-lg bg-white/10 p-2 backdrop-blur-md">
                <WalletIcon className="size-5 text-white" />
              </div>
              <p className="text-sm font-medium text-slate-300">Tổng số dư khả dụng</p>
            </div>

            <h2 className="num mt-2 text-4xl font-bold tracking-tight">
              {wallet.data ? formatVnd(wallet.data.available) : <Skeleton className="h-10 w-64 !bg-white/10" />}
            </h2>

            {!!wallet.data?.held && (
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-400 font-medium">
                <span className="inline-block size-2 rounded-full bg-amber-400 animate-pulse" />
                {formatVnd(wallet.data.held)} đang xử lý rút
              </p>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/payments" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-900 hover:bg-slate-50 transition-all active:scale-95 shadow-lg shadow-white/5">
                <PlusCircle className="size-4" /> Nạp tiền
              </Link>
              <Link href="/payments?tab=withdraw" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 backdrop-blur-sm px-6 py-3 text-sm font-bold text-white hover:bg-white/10 transition-all active:scale-95">
                Rút tiền
              </Link>
            </div>
          </div>

          {/* Abstract background shapes */}
          <div className="absolute -right-8 -top-8 size-48 rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 size-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </motion.section>

        {/* Financial Overview KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
          <motion.div variants={itemVariants}>
            <Kpi
              label="Tổng gốc hiện có"
              value={s ? formatVnd(s.totalPrincipal) : <Skeleton className="h-8 w-28" />}
              sub={s ? `${s.activeCount} gói đang tiết kiệm` : ""}
              icon={<Landmark className="size-4" />}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <Kpi
              label="Lãi đã tích lũy"
              value={s ? formatVnd(s.accruedInterest) : <Skeleton className="h-8 w-24" />}
              sub="Dự kiến trả khi đáo hạn"
              tone="grow"
              icon={<TrendingUp className="size-4" />}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <Kpi
              label="Lãi dự kiến cả kỳ"
              value={s ? formatVnd(s.expectedInterest) : <Skeleton className="h-8 w-24" />}
              sub="Tổng thu nhập ước tính"
              tone="primary"
              icon={<Calendar className="size-4" />}
            />
          </motion.div>

          {/* Upcoming Maturity Notification */}
          {nextAccount && (
            <motion.div
              variants={itemVariants}
              className="col-span-full rounded-2xl bg-amber-50 border border-amber-100 p-4 flex items-start gap-4 shadow-xs"
            >
              <div className="rounded-full bg-amber-100 p-2 text-amber-600 shrink-0">
                <Calendar className="size-4" />
              </div>
              <div className="text-sm">
                <p className="font-bold text-amber-900 mb-0.5">Sắp đến ngày đáo hạn!</p>
                <p className="text-amber-800/80 leading-relaxed">
                  Gói <span className="font-bold">{nextAccount.productName}</span> của bạn sẽ đáo hạn sau <span className="font-bold text-amber-900">{Math.max(0, daysBetween(today, nextAccount.maturityDate))} ngày</span> ({formatDate(nextAccount.maturityDate)}). Phương thức xử lý: <span className="font-bold">{optionLabel[nextAccount.maturityOption].toLowerCase()}</span>.
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Chart Section */}
      <motion.div variants={itemVariants}>
        <AssetChart totalPrincipal={s?.totalPrincipal ?? 0} expectedInterest={s?.expectedInterest ?? 0} />
      </motion.div>

      {/* Middle Section: Active Savings & Market Rates */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.section variants={itemVariants} className={`${card} lg:col-span-8 overflow-hidden`}>
          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Gói tiết kiệm đang chạy</h3>
              <p className="text-xs text-slate-500 font-medium">Theo dõi tiến trình sinh lời của bạn</p>
            </div>
            <Link href="/savings" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
              Tất cả <ChevronRight className="size-4" />
            </Link>
          </div>

          <div className="overflow-x-auto overflow-y-hidden">
            {savings.isPending && <TableSkeleton />}
            {savings.isError && <p className="text-center py-8 text-sm text-red-500 font-medium">Không thể tải danh sách tiết kiệm.</p>}
            {savings.isSuccess && activeAccounts.length === 0 && (
              <div className="text-center py-12">
                <div className="mx-auto size-12 rounded-full bg-slate-50 grid place-items-center mb-3">
                  <PiggyBank className="size-6 text-slate-400" />
                </div>
                <p className="text-sm text-slate-500 font-medium mb-4">Bạn chưa có khoản tiết kiệm nào.</p>
                <Link href="/savings/new" className={btnPrimary}>Bắt đầu gửi ngay</Link>
              </div>
            )}

            {activeAccounts.length > 0 && (
              <table className="w-full">
                <thead>
                  <tr>
                    {["Sản phẩm", "Số tiền gốc", "Lãi suất", "Tiến độ", "Ngày đáo hạn"].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {activeAccounts.map((a) => {
                    const progressDays = Math.min(a.termDays, Math.max(0, daysBetween(a.startDate, today)));
                    const progressPct = (progressDays / a.termDays) * 100;
                    return (
                      <tr key={a.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className={td}>
                          <Link href={`/savings/${a.id}`} className="block">
                            <span className="font-bold text-slate-900 group-hover:text-primary transition-colors">{a.productName}</span>
                            <span className="block text-[10px] uppercase tracking-wider font-bold text-slate-400">Chu kỳ {a.cycleNo}</span>
                          </Link>
                        </td>
                        <td className={td}><span className="font-semibold text-slate-900">{formatVnd(a.principal)}</span></td>
                        <td className={td}><Chip tone="ok" className="bg-emerald-50/50">{a.annualRatePercent}%/năm</Chip></td>
                        <td className={td}>
                          <div className="w-40 min-w-40">
                            <Bar pct={progressPct} h="h-1.5" color="bg-emerald-500" />
                            <div className="mt-1 flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                              <span>{progressDays} ngày</span>
                              <span>{a.termDays} ngày</span>
                            </div>
                          </div>
                        </td>
                        <td className={td}><span className="font-medium text-slate-600">{formatDate(a.maturityDate)}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </motion.section>

        {/* Market Rates Widget */}
        <motion.section variants={itemVariants} className={`${card} lg:col-span-4`}>
          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="text-lg font-bold text-slate-900">Lãi suất thị trường</h3>
            <Link href="/savings/new" className="inline-flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
              <PlusCircle className="size-5" />
            </Link>
          </div>

          <div className="space-y-1">
            {products.isPending && <TableSkeleton rows={4} />}
            {products.data?.map((p) => (
              <div key={p.code} className="flex items-center justify-between p-3 rounded-2xl hover:bg-slate-50 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-slate-100 grid place-items-center text-slate-500 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                    <TrendingUp className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{p.name}</p>
                    <p className="text-[11px] font-medium text-slate-500 tracking-tight">Kỳ hạn {p.termDays} ngày</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-emerald-600">{p.annualRatePercent}%</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mỗi năm</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-slate-50 p-4 border border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 text-center">Gợi ý dành cho bạn</p>
            <p className="text-xs text-slate-600 text-center leading-relaxed font-medium">
              Gói <span className="font-bold text-primary">Tiết kiệm Linh hoạt</span> đang có lợi suất tối ưu cho mục tiêu ngắn hạn.
            </p>
          </div>
        </motion.section>
      </div>

      {/* Bottom Section: Recent Transactions */}
      <motion.section variants={itemVariants} className={`${card} overflow-hidden`}>
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Giao dịch gần đây</h3>
            <p className="text-xs text-slate-500 font-medium">Quản lý dòng tiền nạp và rút</p>
          </div>
          <Link href="/wallet" className={btnLight}>
            Xem chi tiết sao kê
          </Link>
        </div>

        <div className="overflow-x-auto">
          {payments.isPending && <TableSkeleton rows={3} />}
          {payments.isError && <p className="text-center py-8 text-sm text-red-500 font-medium">Không thể tải lịch sử giao dịch.</p>}
          {payments.data?.length === 0 && (
            <div className="text-center py-10">
              <p className="text-sm text-slate-500 font-medium">Bạn chưa thực hiện giao dịch nạp hoặc rút nào.</p>
            </div>
          )}

          {!!payments.data?.length && (
            <table className="w-full">
              <thead>
                <tr>
                  {["Thời gian", "Phân loại", "Mã đơn hàng", "Số tiền", "Trạng thái"].map((h) => (
                    <th key={h} className={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {payments.data.map((p) => (
                  <tr key={p.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className={td}>
                      <span className="block font-medium text-slate-700">{formatDate(p.createdAt)}</span>
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{formatDateTime(p.createdAt).split(" ")[1]}</span>
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "size-8 rounded-lg grid place-items-center",
                          p.direction === "DEPOSIT" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                        )}>
                          {p.direction === "DEPOSIT" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </div>
                        <span className="font-bold text-slate-900">{p.direction === "DEPOSIT" ? "Nạp tiền" : "Rút tiền"}</span>
                      </div>
                    </td>
                    <td className={`${td} text-xs font-mono text-slate-400`}>{p.orderCode}</td>
                    <td className={`${td} font-bold text-lg ${p.direction === "DEPOSIT" ? "text-emerald-600" : "text-slate-900"}`}>
                      {p.direction === "DEPOSIT" ? "+" : "-"}{formatVnd(p.amount)}
                    </td>
                    <td className={td}>
                      <Chip tone={paymentTone(p.status)} className="font-bold uppercase tracking-tighter">
                        {paymentStatusLabel[p.status]}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.section>
    </motion.div>
  );
}
