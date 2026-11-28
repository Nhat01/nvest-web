"use client";
import Link from "next/link";
import { TableSkeleton } from "@/components/ui";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate, formatVnd } from "@/lib/format";
import { statusLabel } from "@/lib/labels";
import type { SavingsAccount } from "@/lib/types";

export default function SavingsList() {
  const { data, isPending, isError } = useQuery({ queryKey: ["savings"], queryFn: () => api<SavingsAccount[]>("/api/savings") });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Gói tiết kiệm</h1>
        <Link href="/savings/new" className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white">Mở gói mới</Link>
      </div>
      {isPending && <TableSkeleton rows={3} />}
      {isError && <p role="alert" className="text-danger">Không tải được danh sách gói. Tải lại trang để thử lại.</p>}
      {data?.length === 0 && <p className="text-muted">Bạn chưa có gói nào. Mở gói đầu tiên để bắt đầu sinh lãi.</p>}
      <ul className="space-y-3">
        {data?.map((a) => (
          <li key={a.id}>
            <Link href={`/savings/${a.id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-grow">
              <div className="flex items-baseline justify-between">
                <span className="font-medium">{a.productName} <span className="text-sm text-muted">kỳ {a.cycleNo}</span></span>
                <span className={`text-sm ${a.status === "ACTIVE" ? "text-grow" : "text-muted"}`}>{statusLabel[a.status]}</span>
              </div>
              <p className="num mt-1 text-xl font-semibold">{formatVnd(a.principal)}</p>
              <p className="text-sm text-muted">{a.annualRatePercent}%/năm, {formatDate(a.startDate)} đến {formatDate(a.maturityDate)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
