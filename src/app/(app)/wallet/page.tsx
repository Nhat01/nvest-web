"use client";
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, ApiError, download } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { balanceTypeLabel, directionLabel, txLabel } from "@/lib/labels";
import { Busy, Kpi, Skeleton, TableSkeleton, btnLight, card, input, td, th, btnPrimary } from "@/components/ui";
import type { Balance, BalanceType, LedgerTxType, Page, StatementLine, TransactionDirection } from "@/lib/types";
import { Wallet as WalletIcon, Download, Filter, Search, ArrowDownLeft, ArrowUpRight, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const SIZE = 10;
const TX_TYPES = Object.keys(txLabel) as LedgerTxType[];

export default function WalletPage() {
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [type, setType] = useState<"" | LedgerTxType>("");
  const [balanceType, setBalanceType] = useState<"" | BalanceType>("");
  const [direction, setDirection] = useState<"" | TransactionDirection>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");

  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });

  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 300);
    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => { setPage(0); }, [type, balanceType, direction, from, to, minAmount, maxAmount, q]);

  const filters = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), size: String(SIZE) });
    if (type) p.set("type", type);
    if (balanceType) p.set("balanceType", balanceType);
    if (direction) p.set("direction", direction);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (minAmount) p.set("minAmount", minAmount);
    if (maxAmount) p.set("maxAmount", maxAmount);
    if (q) p.set("q", q);
    return p;
  }, [page, type, balanceType, direction, from, to, minAmount, maxAmount, q]);

  const lines = useQuery({
    queryKey: ["statement", filters.toString()],
    placeholderData: keepPreviousData,
    queryFn: () => api<Page<StatementLine>>(`/api/wallet/transactions?${filters}`),
  });
  const data = lines.data;

  const [exporting, setExporting] = useState(false);
  const [note, setNote] = useState("");
  const hasFilters = !!(type || balanceType || direction || from || to || minAmount || maxAmount || q);

  function clearFilters() {
    setType(""); setBalanceType(""); setDirection(""); setFrom(""); setTo("");
    setMinAmount(""); setMaxAmount(""); setQInput(""); setQ(""); setPage(0);
  }

  async function onExport() {
    setExporting(true); setNote("");
    try {
      const p = new URLSearchParams(filters);
      p.delete("page"); p.delete("size");
      const r = await download(`/api/wallet/transactions/export?${p}`);
      const url = URL.createObjectURL(r.blob);
      const a = document.createElement("a");
      a.href = url; a.download = r.filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote(r.truncated ? `Đã tải ${r.rows ?? ""} dòng (cắt bớt ở 10.000 dòng).` : `Đã tải thành công ${r.rows ?? ""} dòng.`);
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Không xuất được tệp CSV.");
    } finally { setExporting(false); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Quản lý Ví & Sao kê</h1>
        <p className="text-sm text-slate-500 font-medium">Theo dõi số dư khả dụng và mọi biến động dòng tiền</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Kpi
          label="Số dư khả dụng"
          value={wallet.data ? formatVnd(wallet.data.available) : <Skeleton className="h-8 w-32" />}
          sub="Sẵn sàng để mở gói hoặc rút về ngân hàng"
          tone="grow"
          icon={<WalletIcon className="size-5" />}
        />
        <Kpi
          label="Số dư đang giữ (Held)"
          value={wallet.data ? formatVnd(wallet.data.held) : <Skeleton className="h-8 w-28" />}
          sub="Đang trong lệnh chờ xử lý"
          icon={<Lock className="size-5" />}
        />
      </div>

      <section className={`${card} transition-opacity ${lines.isPlaceholderData ? "opacity-60" : ""}`} aria-busy={lines.isFetching}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Sao kê biến động số dư</h2>
            <p className="text-xs text-slate-500 font-medium">Hạch toán chuẩn xác theo thời gian thực</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs font-bold text-primary hover:underline">
                Xoá bộ lọc
              </button>
            )}
            <button
              onClick={() => setShowFilters((v) => !v)}
              className={btnLight}
            >
              <Filter className="size-4" /> {showFilters ? "Ẩn bộ lọc" : "Bộ lọc nâng cao"}
            </button>
            <button
              onClick={onExport}
              disabled={exporting}
              className={btnLight}
            >
              <Busy on={exporting}>
                <Download className="size-4" /> Xuất CSV
              </Busy>
            </button>
          </div>
        </div>

        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl bg-slate-50 p-5 border border-slate-200/80"
          >
            <label className="text-xs font-semibold text-slate-600">Loại giao dịch
              <select value={type} onChange={(e) => setType(e.target.value as "" | LedgerTxType)} className={`${input} mt-1.5 text-slate-900 bg-white`}>
                <option value="">Tất cả loại giao dịch</option>
                {TX_TYPES.map((t) => <option key={t} value={t}>{txLabel[t]}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Ngăn số dư
              <select value={balanceType} onChange={(e) => setBalanceType(e.target.value as "" | BalanceType)} className={`${input} mt-1.5 text-slate-900 bg-white`}>
                <option value="">Tất cả ngăn</option>
                <option value="AVAILABLE">{balanceTypeLabel.AVAILABLE}</option>
                <option value="HELD">{balanceTypeLabel.HELD}</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Hướng tiền
              <select value={direction} onChange={(e) => setDirection(e.target.value as "" | TransactionDirection)} className={`${input} mt-1.5 text-slate-900 bg-white`}>
                <option value="">Tất cả hướng</option>
                <option value="IN">{directionLabel.IN}</option>
                <option value="OUT">{directionLabel.OUT}</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Từ khoá nội dung
              <div className="relative mt-1.5">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Tìm kiếm giao dịch..." className={`${input} pl-9 text-slate-900 bg-white`} />
              </div>
            </label>
            <label className="text-xs font-semibold text-slate-600">Từ ngày
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} mt-1.5 text-slate-900 bg-white`} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Đến ngày
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} mt-1.5 text-slate-900 bg-white`} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Số tiền từ (VNĐ)
              <input inputMode="numeric" value={minAmount} onChange={(e) => setMinAmount(e.target.value.replace(/\D/g, ""))} placeholder="0" className={`${input} mt-1.5 text-slate-900 bg-white`} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Số tiền đến (VNĐ)
              <input inputMode="numeric" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value.replace(/\D/g, ""))} placeholder="Không giới hạn" className={`${input} mt-1.5 text-slate-900 bg-white`} />
            </label>
          </motion.div>
        )}

        {note && (
          <div role="status" className="mb-4 rounded-xl bg-blue-50 border border-blue-100 p-3.5 text-sm text-blue-700 font-medium">
            {note}
          </div>
        )}

        <div className="overflow-x-auto">
          {lines.isPending && <TableSkeleton rows={5} />}
          {lines.isError && <p role="alert" className="text-red-500 font-medium py-4">Không thể tải sao kê giao dịch.</p>}
          {data?.items.length === 0 && (
            <div className="text-center py-12 text-slate-500 font-medium">
              {hasFilters ? "Không tìm thấy giao dịch nào khớp với bộ lọc." : page === 0 ? "Chưa có biến động số dư nào." : "Không còn dữ liệu."}
            </div>
          )}

          {!!data?.items.length && (
            <table className="w-full">
              <thead>
                <tr>
                  {["Thời gian", "Loại giao dịch", "Ngăn số dư", "Biến động số tiền"].map((h) => (
                    <th key={h} className={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.items.map((l) => (
                  <tr key={l.entryId} className="group hover:bg-slate-50/50 transition-colors">
                    <td className={td}>
                      <span className="font-semibold text-slate-800">{formatDateTime(l.createdAt)}</span>
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "size-8 rounded-lg grid place-items-center",
                          l.amount > 0 ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
                        )}>
                          {l.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </div>
                        <span className="font-bold text-slate-900">{txLabel[l.txType] ?? l.txType}</span>
                      </div>
                    </td>
                    <td className={td}>
                      <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        {balanceTypeLabel[l.balanceType]}
                      </span>
                    </td>
                    <td className={cn(td, "font-bold text-base", l.amount > 0 ? "text-emerald-600" : "text-slate-900")}>
                      {l.amount > 0 ? "+" : ""}{formatVnd(l.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <button
            disabled={!data?.hasPrevious}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className={btnLight}
          >
            Trang trước
          </button>
          <span className="text-xs font-semibold text-slate-500">
            Trang {data ? data.page + 1 : page + 1}{data && data.totalPages > 0 ? ` / ${data.totalPages}` : ""}
            {data ? ` · Tổng số ${data.totalItems} giao dịch` : ""}
          </span>
          <button
            disabled={!data?.hasNext}
            onClick={() => setPage((p) => p + 1)}
            className={btnLight}
          >
            Trang sau
          </button>
        </div>
      </section>
    </div>
  );
}
