"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate, formatDateTime, formatVnd } from "@/lib/format";
import { dashboardAlertLabel, paymentStatusLabel } from "@/lib/labels";
import { Chip, Kpi, TableSkeleton, card, td, th } from "@/components/ui";
import type { AdminDashboard } from "@/lib/types";
import { ShieldAlert, Users, PiggyBank, Wallet, Activity, AlertTriangle, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const n = (v: number) => v.toLocaleString("vi-VN");

export default function AdminDashboardPage() {
  const { data: d, isPending, isError } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => api<AdminDashboard>("/api/admin/dashboard"),
    refetchInterval: 30_000,
  });

  if (isPending) return <TableSkeleton rows={8} />;
  if (isError || !d) {
    return (
      <div className="rounded-2xl bg-red-50 p-6 text-center text-red-700 font-medium">
        Không thể tải số liệu quản trị hệ thống. Vui lòng thử lại sau.
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.05 } }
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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 border-b border-slate-200/60 pb-3">
        <span>🕒 Dữ liệu cập nhật lúc: {formatDateTime(d.generatedAt)}</span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">📅 Ngày nghiệp vụ hệ thống: {formatDate(d.businessDate)}</span>
      </div>

      {d.alerts.length > 0 && (
        <motion.div variants={itemVariants} role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-center gap-3 shadow-xs">
          <AlertTriangle className="size-5 text-red-600 shrink-0" />
          <div>
            <b className="font-bold">Cảnh báo hệ thống:</b> {d.alerts.map((a) => dashboardAlertLabel[a] ?? a).join(" · ")}
          </div>
        </motion.div>
      )}

      {/* Users Section */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Users className="size-4 text-primary" /> Thống kê người dùng
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Kpi label="Tổng tài khoản" value={n(d.users.total)} sub={`${n(d.users.registeredLast7Days)} tài khoản mới (7 ngày qua)`} />
          <Kpi label="Đã xác thực email" value={n(d.users.verified)} sub={`${n(d.users.unverified)} tài khoản chưa kích hoạt`} tone="grow" />
          <Kpi label="Đang bị khóa" value={n(d.users.locked)} sub={`${n(d.users.admins)} tài khoản quản trị viên`} />
        </div>
      </motion.section>

      {/* Savings Section */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <PiggyBank className="size-4 text-emerald-600" /> Tình hình tiết kiệm
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Gói đang chạy" value={n(d.savings.activeCount)} sub={`Tổng gốc ${formatVnd(d.savings.activePrincipal)}`} />
          <Kpi label="Lãi dự kiến cả kỳ" value={formatVnd(d.savings.expectedInterest)} sub="Theo biểu lãi suất đã chốt" tone="grow" />
          <Kpi label={`Đáo hạn trong ${d.savings.maturingSoon.days} ngày`} value={n(d.savings.maturingSoon.count)} sub={`Gốc ${formatVnd(d.savings.maturingSoon.principal)}`} />
          <Kpi label="Quá hạn quyết toán" value={n(d.savings.overdueCount)} sub={`Gốc ${formatVnd(d.savings.overduePrincipal)}`} />
        </div>
      </motion.section>

      {/* Wallets Section */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Wallet className="size-4 text-blue-600" /> Thanh khoản & Ví hệ thống
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Kpi label="Khả dụng người dùng" value={formatVnd(d.wallets.userAvailable)} sub={`Đang giữ lệnh rút: ${formatVnd(d.wallets.userHeld)}`} />
          <Kpi label="Tổng lãi đã chi trả" value={formatVnd(d.wallets.interestDisbursed)} sub={`Quỹ dự trữ lãi: ${formatVnd(d.wallets.interestPoolBalance)}`} tone="grow" />
          <Kpi label="Ví đối ngoại & Custody" value={formatVnd(d.wallets.externalBalance)} sub={`Custody gốc: ${formatVnd(d.wallets.custodyBalance)}`} />
        </div>
      </motion.section>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.section variants={itemVariants} className={`${card} lg:col-span-6 overflow-x-auto`}>
          <h3 className="text-base font-bold text-slate-900 mb-4">Gói tiết kiệm theo sản phẩm</h3>
          {d.savings.byProduct.length === 0 && <p className="text-sm text-slate-500 py-4">Chưa có gói tiết kiệm nào đang hoạt động.</p>}
          {d.savings.byProduct.length > 0 && (
            <table className="w-full">
              <thead>
                <tr>{["Sản phẩm", "Mã", "Số lượng", "Tổng gốc"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {d.savings.byProduct.map((p) => (
                  <tr key={p.code} className="group hover:bg-slate-50/50">
                    <td className={td}><span className="font-bold text-slate-900">{p.name}</span></td>
                    <td className={`${td} font-mono text-xs text-slate-400`}>{p.code}</td>
                    <td className={td}>{n(p.activeCount)} gói</td>
                    <td className={`${td} font-bold text-slate-900`}>{formatVnd(p.principal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.section>

        <motion.section variants={itemVariants} className={`${card} lg:col-span-6 overflow-x-auto`}>
          <h3 className="text-base font-bold text-slate-900 mb-4">Lệnh nạp/rút đang chờ xử lý</h3>
          {d.openPayments.length === 0 && <p className="text-sm text-slate-500 py-4">Không có lệnh nạp rút nào đang treo.</p>}
          {d.openPayments.length > 0 && (
            <table className="w-full">
              <thead>
                <tr>{["Hướng", "Trạng thái", "Số lượng", "Tổng tiền", "Lâu nhất"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {d.openPayments.map((p, i) => (
                  <tr key={i} className="group hover:bg-slate-50/50">
                    <td className={td}>
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        {p.direction === "DEPOSIT" ? <ArrowDownLeft className="size-4 text-emerald-600" /> : <ArrowUpRight className="size-4 text-blue-600" />}
                        {p.direction === "DEPOSIT" ? "Nạp tiền" : "Rút tiền"}
                      </span>
                    </td>
                    <td className={td}><Chip tone="wait">{paymentStatusLabel[p.status]}</Chip></td>
                    <td className={td}>{n(p.count)} lệnh</td>
                    <td className={`${td} font-bold`}>{formatVnd(p.amount)}</td>
                    <td className={`${td} text-xs text-slate-400`}>{formatDateTime(p.oldestCreatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.section>
      </div>

      {/* System Health Section */}
      <motion.section variants={itemVariants} className={card}>
        <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Activity className="size-4 text-emerald-600" /> Trạng thái sức khỏe hệ thống (Health Check)
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Apache Kafka</span>
            <Chip tone={d.health.kafkaEnabled ? "ok" : "neutral"}>{d.health.kafkaEnabled ? "Hoạt động" : "Tắt"}</Chip>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Sổ cái (Ledger)</span>
            <Chip tone={d.health.ledger.consistent ? "ok" : "bad"}>{d.health.ledger.consistent ? "Khớp hoàn toàn" : "Lệch dữ liệu"}</Chip>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Quỹ Custody</span>
            <Chip tone={d.health.custodyMatchesActivePrincipal ? "ok" : "bad"}>{d.health.custodyMatchesActivePrincipal ? "Khớp gốc" : "Lệch gốc"}</Chip>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Outbox Pending</span>
            <span className="font-mono font-bold text-sm text-slate-900">{n(d.health.outboxPending)}</span>
          </div>
        </div>

        {!d.health.ledger.consistent && (
          <div className="mt-4 rounded-xl bg-red-50 p-4 border border-red-200 text-xs text-red-700 font-medium">
            ⚠️ Phát hiện lệch sổ cái: Tổng sổ cái {formatVnd(d.health.ledger.ledgerTotal)} · Tổng ví {formatVnd(d.health.ledger.walletTotal)} · {n(d.health.ledger.mismatchedWallets)} ví bất thường.
          </div>
        )}
      </motion.section>
    </motion.div>
  );
}
