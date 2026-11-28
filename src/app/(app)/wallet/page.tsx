"use client";
import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, ApiError, download } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { balanceTypeLabel, directionLabel, txLabel } from "@/lib/labels";
import { Busy, Kpi, Skeleton, TableSkeleton, btnLight, card, input, td, th } from "@/components/ui";
import type { Balance, BalanceType, LedgerTxType, Page, StatementLine, TransactionDirection } from "@/lib/types";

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

  // Hoãn từ khoá để không gọi API theo từng phím gõ.
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 300);
    return () => clearTimeout(t);
  }, [qInput]);
  // Đổi bộ lọc thì quay về trang đầu.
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
      p.delete("page"); p.delete("size");   // export lấy toàn bộ theo bộ lọc, không phân trang
      const r = await download(`/api/wallet/transactions/export?${p}`);
      const url = URL.createObjectURL(r.blob);
      const a = document.createElement("a");
      a.href = url; a.download = r.filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote(r.truncated
        ? `Đã tải ${r.rows ?? ""} dòng (dữ liệu bị cắt bớt ở 10.000 dòng).`
        : `Đã tải ${r.rows ?? ""} dòng.`);
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Không xuất được CSV.");
    } finally { setExporting(false); }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Ví</h1>
      <div className="flex flex-col gap-3.5 sm:flex-row">
        <Kpi label="Khả dụng" value={wallet.data ? formatVnd(wallet.data.available) : <Skeleton className="h-7 w-28" />} sub="Dùng để mở gói hoặc rút" tone="grow" />
        <Kpi label="Đang giữ" value={wallet.data ? formatVnd(wallet.data.held) : <Skeleton className="h-7 w-24" />} sub="Các lệnh rút chưa hoàn tất" />
      </div>
      <section className={`${card} overflow-x-auto transition-opacity ${lines.isPlaceholderData ? "opacity-60" : ""}`} aria-busy={lines.isFetching}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[17px] font-semibold">Sao kê</h2>
          <div className="flex flex-wrap items-center gap-2">
            {hasFilters && <button onClick={clearFilters} className="text-[13px] text-grow underline">Xoá lọc</button>}
            <button onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className={btnLight}>{showFilters ? "Ẩn bộ lọc" : "Bộ lọc"}</button>
            <button onClick={onExport} disabled={exporting} className={btnLight}><Busy on={exporting}>{exporting ? "Đang xuất" : "Xuất CSV"}</Busy></button>
          </div>
        </div>

        {showFilters && (
          <div className="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[13px] text-muted">Loại giao dịch
              <select value={type} onChange={(e) => setType(e.target.value as "" | LedgerTxType)} className={`${input} mt-1 text-ink`}>
                <option value="">Tất cả</option>
                {TX_TYPES.map((t) => <option key={t} value={t}>{txLabel[t]}</option>)}
              </select>
            </label>
            <label className="text-[13px] text-muted">Ngăn số dư
              <select value={balanceType} onChange={(e) => setBalanceType(e.target.value as "" | BalanceType)} className={`${input} mt-1 text-ink`}>
                <option value="">Tất cả</option>
                <option value="AVAILABLE">{balanceTypeLabel.AVAILABLE}</option>
                <option value="HELD">{balanceTypeLabel.HELD}</option>
              </select>
            </label>
            <label className="text-[13px] text-muted">Hướng tiền
              <select value={direction} onChange={(e) => setDirection(e.target.value as "" | TransactionDirection)} className={`${input} mt-1 text-ink`}>
                <option value="">Tất cả</option>
                <option value="IN">{directionLabel.IN}</option>
                <option value="OUT">{directionLabel.OUT}</option>
              </select>
            </label>
            <label className="text-[13px] text-muted">Từ khoá
              <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Nội dung giao dịch" className={`${input} mt-1 text-ink`} />
            </label>
            <label className="text-[13px] text-muted">Từ ngày
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} mt-1 text-ink`} />
            </label>
            <label className="text-[13px] text-muted">Đến ngày
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} mt-1 text-ink`} />
            </label>
            <label className="text-[13px] text-muted">Tiền từ
              <input inputMode="numeric" value={minAmount} onChange={(e) => setMinAmount(e.target.value.replace(/\D/g, ""))} placeholder="0" className={`${input} mt-1 text-ink`} />
            </label>
            <label className="text-[13px] text-muted">Đến
              <input inputMode="numeric" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value.replace(/\D/g, ""))} placeholder="Không giới hạn" className={`${input} mt-1 text-ink`} />
            </label>
          </div>
        )}

        {note && <p role="status" className="mb-3 rounded-lg bg-wash p-2.5 text-sm">{note}</p>}
        {lines.isPending && <TableSkeleton rows={5} />}
        {lines.isError && <p role="alert" className="text-danger">{lines.error instanceof ApiError ? lines.error.message : "Không tải được sao kê."}</p>}
        {data?.items.length === 0 && (
          <p className="text-muted">{hasFilters ? "Không có giao dịch khớp bộ lọc." : page === 0 ? "Chưa có biến động nào." : "Không còn giao dịch nào."}</p>
        )}
        {!!data?.items.length && <table className="w-full border-collapse"><thead><tr>{["Thời gian", "Loại", "Ngăn số dư", "Số tiền"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{data.items.map((l) => <tr key={l.entryId}>
            <td className={td}>{formatDateTime(l.createdAt)}</td><td className={td}>{txLabel[l.txType] ?? l.txType}</td>
            <td className={`${td} text-muted`}>{balanceTypeLabel[l.balanceType]}</td>
            <td className={`${td} font-semibold ${l.amount > 0 ? "text-[#17614e]" : ""}`}>{l.amount > 0 ? "+" : ""}{formatVnd(l.amount)}</td></tr>)}</tbody></table>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button disabled={!data?.hasPrevious} onClick={() => setPage((p) => Math.max(0, p - 1))} className={`${btnLight} disabled:opacity-50`}>Trang trước</button>
          <span className="text-sm text-muted">
            Trang {data ? data.page + 1 : page + 1}{data && data.totalPages > 0 ? `/${data.totalPages}` : ""}
            {data ? ` · ${data.totalItems} giao dịch` : ""}
          </span>
          <button disabled={!data?.hasNext} onClick={() => setPage((p) => p + 1)} className={`${btnLight} disabled:opacity-50`}>Trang sau</button>
        </div>
      </section>
    </div>
  );
}
