"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { daysBetween, formatDate, formatDateTime, formatVnd, todayVn } from "@/lib/format";
import { shortOption, optionLabel, paymentStatusLabel } from "@/lib/labels";
import { Bar, Chip, Kpi, Skeleton, TableSkeleton, card, paymentTone, td, th } from "@/components/ui";
import type { Balance, Payment, Product, SavingsAccount, SavingsSummary } from "@/lib/types";

export default function Dashboard() {
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });
  const savings = useQuery({ queryKey: ["savings"], queryFn: () => api<SavingsAccount[]>("/api/savings") });
  const summary = useQuery({ queryKey: ["savings", "summary"], queryFn: () => api<SavingsSummary>("/api/savings/summary") });
  const products = useQuery({ queryKey: ["products"], queryFn: () => api<Product[]>("/api/savings/products") });
  const payments = useQuery({ queryKey: ["payments", 5], queryFn: () => api<Payment[]>("/api/payments?size=5") });
  const today = todayVn();
  const active = (savings.data ?? []).filter((a) => a.status === "ACTIVE");
  const next = [...active].sort((a, b) => a.maturityDate.localeCompare(b.maturityDate))[0];
  const s = summary.data;

  return (
    <div className="space-y-5">
      {(wallet.isError || summary.isError) && <p role="alert" className="rounded-lg bg-[#f6dcd9] p-3 text-sm text-danger">Không tải được một phần dữ liệu. Tải lại trang để thử lại.</p>}
      <div className="flex flex-col gap-5 lg:flex-row">
        <section className="rounded-2xl bg-ink p-6 text-white lg:w-[420px]">
          <p className="text-sm opacity-80">Số dư khả dụng</p>
          <p className="num my-1 text-4xl font-semibold tracking-tight">{wallet.data ? formatVnd(wallet.data.available) : <Skeleton className="h-10 w-56 !bg-white/25" />}</p>
          {!!wallet.data?.held && <p className="text-[13px] opacity-80">{formatVnd(wallet.data.held)} đang chờ rút</p>}
          <div className="mt-5 flex gap-2.5">
            <Link href="/payments" className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-ink">Nạp tiền</Link>
            <Link href="/payments?tab=withdraw" className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-medium">Rút tiền</Link>
          </div>
        </section>
        <div className="flex flex-1 flex-col gap-3.5">
          <div className="flex flex-1 flex-col gap-3.5 sm:flex-row">
            <Kpi label="Tổng gốc đang gửi" value={s ? formatVnd(s.totalPrincipal) : <Skeleton className="h-7 w-28" />} sub={s ? `${s.activeCount} gói đang chạy` : ""} />
            <Kpi label="Lãi tạm tính" value={s ? formatVnd(s.accruedInterest) : <Skeleton className="h-7 w-24" />} sub="Đến hết hôm qua, trả khi đáo hạn" tone="grow" />
            <Kpi label="Lãi dự kiến cả kỳ" value={s ? formatVnd(s.expectedInterest) : <Skeleton className="h-7 w-24" />} sub="Theo lãi suất đã chốt" />
          </div>
          {next && <p className="rounded-[10px] bg-sunbg px-4 py-2.5 text-[13px] text-[#5b3f00]">
            Gói {next.productName} đáo hạn sau {Math.max(0, daysBetween(today, next.maturityDate))} ngày ({formatDate(next.maturityDate)}), cách xử lý: {optionLabel[next.maturityOption].toLowerCase()}.</p>}
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row">
        <section className={`${card} flex-1 overflow-x-auto`}>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[17px] font-semibold">Gói đang chạy</h2><Link href="/savings" className="text-[13px] text-grow">Xem tất cả</Link></div>
          {savings.isPending && <TableSkeleton />}
          {savings.isError && <p role="alert" className="text-danger">Không tải được danh sách gói.</p>}
          {savings.isSuccess && active.length === 0 && <p className="text-muted">Bạn chưa có gói nào. <Link href="/savings/new" className="text-grow underline">Mở gói đầu tiên</Link> để bắt đầu sinh lãi.</p>}
          {active.length > 0 && (
            <table className="w-full border-collapse"><thead><tr>{["Gói", "Số tiền", "Lãi suất", "Tiến độ", "Đáo hạn", "Khi đáo hạn"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{active.map((a) => { const d = Math.min(a.termDays, Math.max(0, daysBetween(a.startDate, today))); return (
                <tr key={a.id}>
                  <td className={td}><Link href={`/savings/${a.id}`} className="font-semibold hover:underline">{a.productName}</Link><br /><span className="text-xs text-muted">Kỳ {a.cycleNo}</span></td>
                  <td className={td}>{formatVnd(a.principal)}</td>
                  <td className={`${td} font-medium text-grow`}>{a.annualRatePercent}%/năm</td>
                  <td className={td}><div className="w-32"><Bar pct={(d / a.termDays) * 100} h="h-1.5" /></div><span className="text-xs text-muted">{d}/{a.termDays} ngày</span></td>
                  <td className={td}>{formatDate(a.maturityDate)}</td>
                  <td className={td}><Chip>{shortOption[a.maturityOption]}</Chip></td>
                </tr>); })}</tbody></table>)}
        </section>
        <section className={`${card} lg:w-80`}>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[17px] font-semibold">Lãi suất hôm nay</h2><Link href="/savings/new" className="text-[13px] text-grow">Mở gói</Link></div>
          {products.isPending && <TableSkeleton rows={3} />}
          {products.data?.map((p) => <div key={p.code} className="flex justify-between border-t border-line py-2.5 text-sm"><span>{p.name}<br /><span className="text-xs text-muted">từ {formatVnd(p.minAmount)}</span></span><b className="text-xl text-grow">{p.annualRatePercent}%</b></div>)}
        </section>
      </div>

      <section className={`${card} overflow-x-auto`}>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-[17px] font-semibold">Giao dịch gần đây</h2><Link href="/wallet" className="text-[13px] text-grow">Xem sao kê</Link></div>
        {payments.isPending && <TableSkeleton rows={3} />}
        {payments.isError && <p role="alert" className="text-danger">Không tải được giao dịch gần đây.</p>}
        {payments.data?.length === 0 && <p className="text-muted">Chưa có giao dịch nạp hoặc rút nào.</p>}
        {!!payments.data?.length && <table className="w-full border-collapse"><thead><tr>{["Thời gian", "Loại", "Mã đơn", "Số tiền", "Trạng thái"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{payments.data.map((p) => <tr key={p.id}>
            <td className={td}>{formatDateTime(p.createdAt)}</td><td className={td}>{p.direction === "DEPOSIT" ? "Nạp tiền" : "Rút tiền"}</td>
            <td className={`${td} text-muted`}>{p.orderCode}</td>
            <td className={`${td} font-semibold ${p.direction === "DEPOSIT" ? "text-[#17614e]" : ""}`}>{p.direction === "DEPOSIT" ? "+" : "-"}{formatVnd(p.amount)}</td>
            <td className={td}><Chip tone={paymentTone(p.status)}>{paymentStatusLabel[p.status]}</Chip></td></tr>)}</tbody></table>}
      </section>
    </div>
  );
}
