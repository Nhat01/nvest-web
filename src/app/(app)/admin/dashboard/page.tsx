"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate, formatDateTime, formatVnd } from "@/lib/format";
import { dashboardAlertLabel, paymentStatusLabel } from "@/lib/labels";
import { Chip, Kpi, TableSkeleton, card, td, th } from "@/components/ui";
import type { AdminDashboard } from "@/lib/types";

const n = (v: number) => v.toLocaleString("vi-VN");

export default function AdminDashboardPage() {
  const { data: d, isPending, isError } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => api<AdminDashboard>("/api/admin/dashboard"),
    refetchInterval: 30_000,
  });

  if (isPending) return <TableSkeleton rows={6} />;
  if (isError || !d) return <p role="alert" className="text-danger">Không tải được số liệu quản trị.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>Cập nhật {formatDateTime(d.generatedAt)}</span>
        <span>Ngày nghiệp vụ {formatDate(d.businessDate)}</span>
      </div>

      {d.alerts.length > 0 && (
        <div role="alert" className="rounded-lg bg-[#f6dcd9] p-3 text-sm text-danger">
          <b>Cảnh báo:</b> {d.alerts.map((a) => dashboardAlertLabel[a] ?? a).join(" · ")}
        </div>
      )}

      <section>
        <h2 className="mb-2 text-[17px] font-semibold">Người dùng</h2>
        <div className="flex flex-col gap-3.5 sm:flex-row">
          <Kpi label="Tổng tài khoản" value={n(d.users.total)} sub={`${n(d.users.registeredLast7Days)} mới trong 7 ngày`} />
          <Kpi label="Đã xác thực" value={n(d.users.verified)} sub={`${n(d.users.unverified)} chưa xác thực`} tone="grow" />
          <Kpi label="Đang bị khóa" value={n(d.users.locked)} sub={`${n(d.users.admins)} quản trị viên`} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-[17px] font-semibold">Tiết kiệm</h2>
        <div className="flex flex-col gap-3.5 sm:flex-row">
          <Kpi label="Gói đang chạy" value={n(d.savings.activeCount)} sub={`Tổng gốc ${formatVnd(d.savings.activePrincipal)}`} />
          <Kpi label="Lãi dự kiến cả kỳ" value={formatVnd(d.savings.expectedInterest)} sub="Theo lãi suất đã chốt" tone="grow" />
          <Kpi label={`Đáo hạn trong ${d.savings.maturingSoon.days} ngày`} value={n(d.savings.maturingSoon.count)}
            sub={`Gốc ${formatVnd(d.savings.maturingSoon.principal)} · lãi ${formatVnd(d.savings.maturingSoon.expectedInterest)}`} />
          <Kpi label="Quá hạn chưa quyết toán" value={n(d.savings.overdueCount)} sub={`Gốc ${formatVnd(d.savings.overduePrincipal)}`} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-[17px] font-semibold">Ví hệ thống</h2>
        <div className="flex flex-col gap-3.5 sm:flex-row">
          <Kpi label="Khả dụng của người dùng" value={formatVnd(d.wallets.userAvailable)} sub={`Đang giữ ${formatVnd(d.wallets.userHeld)}`} />
          <Kpi label="Lãi đã chi" value={formatVnd(d.wallets.interestDisbursed)} sub={`Quỹ lãi ${formatVnd(d.wallets.interestPoolBalance)}`} tone="grow" />
          <Kpi label="Ví đối ngoại" value={formatVnd(d.wallets.externalBalance)} sub={`Custody ${formatVnd(d.wallets.custodyBalance)}`} />
        </div>
      </section>

      <div className="flex flex-col gap-5 lg:flex-row">
        <section className={`${card} flex-1 overflow-x-auto`}>
          <h2 className="mb-3 text-[17px] font-semibold">Gói theo sản phẩm</h2>
          {d.savings.byProduct.length === 0 && <p className="text-sm text-muted">Chưa có gói nào đang chạy.</p>}
          {d.savings.byProduct.length > 0 && (
            <table className="w-full border-collapse">
              <thead><tr>{["Sản phẩm", "Mã", "Số gói", "Tổng gốc"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{d.savings.byProduct.map((p) => (
                <tr key={p.code}><td className={td}>{p.name}</td><td className={`${td} text-muted`}>{p.code}</td>
                  <td className={td}>{n(p.activeCount)}</td><td className={td}>{formatVnd(p.principal)}</td></tr>))}</tbody>
            </table>)}
        </section>

        <section className={`${card} flex-1 overflow-x-auto`}>
          <h2 className="mb-3 text-[17px] font-semibold">Lệnh nạp/rút đang mở</h2>
          {d.openPayments.length === 0 && <p className="text-sm text-muted">Không có lệnh nào đang chờ xử lý.</p>}
          {d.openPayments.length > 0 && (
            <table className="w-full border-collapse">
              <thead><tr>{["Hướng", "Trạng thái", "Số lệnh", "Số tiền", "Cũ nhất"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{d.openPayments.map((p, i) => (
                <tr key={i}><td className={td}>{p.direction === "DEPOSIT" ? "Nạp tiền" : "Rút tiền"}</td>
                  <td className={td}><Chip tone="wait">{paymentStatusLabel[p.status]}</Chip></td>
                  <td className={td}>{n(p.count)}</td><td className={td}>{formatVnd(p.amount)}</td>
                  <td className={`${td} text-muted`}>{formatDateTime(p.oldestCreatedAt)}</td></tr>))}</tbody>
            </table>)}
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-3 text-[17px] font-semibold">Sức khỏe hệ thống</h2>
        <div className="grid gap-2.5 text-sm sm:grid-cols-2">
          <p className="flex items-center gap-2">Kafka <Chip tone={d.health.kafkaEnabled ? "ok" : "neutral"}>{d.health.kafkaEnabled ? "Bật" : "Tắt"}</Chip></p>
          <p className="flex items-center gap-2">Sổ cái <Chip tone={d.health.ledger.consistent ? "ok" : "bad"}>{d.health.ledger.consistent ? "Khớp" : "Lệch"}</Chip></p>
          <p className="flex items-center gap-2">Custody <Chip tone={d.health.custodyMatchesActivePrincipal ? "ok" : "bad"}>{d.health.custodyMatchesActivePrincipal ? "Khớp gốc" : "Lệch gốc"}</Chip></p>
          <p className="text-muted">Outbox chờ: <b className="text-ink">{n(d.health.outboxPending)}</b>
            {d.health.outboxOldestAgeSeconds != null && ` · cũ nhất ${n(d.health.outboxOldestAgeSeconds)} giây`}</p>
        </div>
        {!d.health.ledger.consistent && (
          <p className="mt-2 text-xs text-danger">
            Tổng sổ cái {formatVnd(d.health.ledger.ledgerTotal)} · tổng ví {formatVnd(d.health.ledger.walletTotal)} · {n(d.health.ledger.mismatchedWallets)} ví lệch.
          </p>
        )}
      </section>
    </div>
  );
}
