"use client";
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { txLabel } from "@/lib/labels";
import { Kpi, Skeleton, TableSkeleton, btnLight, card, td, th } from "@/components/ui";
import type { Balance, StatementLine } from "@/lib/types";

const SIZE = 10;
export default function WalletPage() {
  const [page, setPage] = useState(0);
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });
  const lines = useQuery({ queryKey: ["statement", page], placeholderData: keepPreviousData,
    queryFn: () => api<StatementLine[]>(`/api/wallet/transactions?page=${page}&size=${SIZE}`) });
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Ví</h1>
      <div className="flex flex-col gap-3.5 sm:flex-row">
        <Kpi label="Khả dụng" value={wallet.data ? formatVnd(wallet.data.available) : <Skeleton className="h-7 w-28" />} sub="Dùng để mở gói hoặc rút" tone="grow" />
        <Kpi label="Đang giữ" value={wallet.data ? formatVnd(wallet.data.held) : <Skeleton className="h-7 w-24" />} sub="Các lệnh rút chưa hoàn tất" />
      </div>
      <section className={`${card} overflow-x-auto transition-opacity ${lines.isPlaceholderData ? "opacity-60" : ""}`} aria-busy={lines.isFetching}>
        <h2 className="mb-3 text-[17px] font-semibold">Sao kê</h2>
        {lines.isPending && <TableSkeleton rows={5} />}
        {lines.isError && <p role="alert" className="text-danger">Không tải được sao kê.</p>}
        {lines.data?.length === 0 && <p className="text-muted">{page === 0 ? "Chưa có biến động nào." : "Không còn giao dịch nào."}</p>}
        {!!lines.data?.length && <table className="w-full border-collapse"><thead><tr>{["Thời gian", "Loại", "Ngăn số dư", "Số tiền"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{lines.data.map((l) => <tr key={l.entryId}>
            <td className={td}>{formatDateTime(l.createdAt)}</td><td className={td}>{txLabel[l.txType] ?? l.txType}</td>
            <td className={`${td} text-muted`}>{l.balanceType === "AVAILABLE" ? "Khả dụng" : "Đang giữ"}</td>
            <td className={`${td} font-semibold ${l.amount > 0 ? "text-[#17614e]" : ""}`}>{l.amount > 0 ? "+" : ""}{formatVnd(l.amount)}</td></tr>)}</tbody></table>}
        <div className="mt-4 flex items-center gap-3">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className={`${btnLight} disabled:opacity-50`}>Trang trước</button>
          <span className="text-sm text-muted">Trang {page + 1}</span>
          <button disabled={(lines.data?.length ?? 0) < SIZE} onClick={() => setPage(page + 1)} className={`${btnLight} disabled:opacity-50`}>Trang sau</button>
        </div>
      </section>
    </div>
  );
}
