"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, newIdempotencyKey } from "@/lib/api";
import { addDays, estimateInterest, formatDate, formatVnd, todayVn } from "@/lib/format";
import { optionLabel } from "@/lib/labels";
import { Busy, Row, TableSkeleton, btnDark, card, input } from "@/components/ui";
import type { Balance, MaturityOption, Product, SavingsAccount, SavingsSimulation } from "@/lib/types";

export default function NewSavings() {
  const router = useRouter();
  const qc = useQueryClient();
  const products = useQuery({ queryKey: ["products"], queryFn: () => api<Product[]>("/api/savings/products") });
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState(0);
  const [option, setOption] = useState<MaturityOption>("PAYOUT_ALL");
  const start = todayVn();
  const product = products.data?.find((p) => p.code === code);
  // Hoãn 300ms để không gọi mô phỏng theo từng phím gõ.
  const [debouncedAmount, setDebouncedAmount] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedAmount(amount), 300);
    return () => clearTimeout(t);
  }, [amount]);
  const canSimulate = !!product && amount > 0 && amount >= product.minAmount && amount <= product.maxAmount;
  // Số liệu lãi lấy từ backend (R2, R8, R23) thay vì tự tính, để không lệch quy tắc nghiệp vụ.
  const simulation = useQuery({
    queryKey: ["simulation", "product", code, debouncedAmount, start],
    enabled: canSimulate && debouncedAmount === amount,
    queryFn: () => api<SavingsSimulation>(
      `/api/savings/products/${code}/simulation?amount=${debouncedAmount}&startDate=${start}`),
  });
  // Một key cho mỗi nội dung yêu cầu: gửi lại cùng nội dung dùng lại key (R38), đổi nội dung thì key mới.
  const key = useMemo(() => newIdempotencyKey(), [code, amount, option]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = useMutation({
    mutationFn: () => api<SavingsAccount>("/api/savings", { method: "POST", idempotencyKey: key, body: { productCode: code, amount, maturityOption: option } }),
    onSuccess: (a) => { qc.invalidateQueries({ queryKey: ["wallet"] }); qc.invalidateQueries({ queryKey: ["savings"] }); router.replace(`/savings/${a.id}`); },
  });
  const outOfRange = !!product && amount > 0 && (amount < product.minAmount || amount > product.maxAmount);
  const tooMuch = !!wallet.data && amount > wallet.data.available;
  const ok = !!product && amount > 0 && !outOfRange && !tooMuch && !open.isPending;
  const sim = simulation.data;
  // Fallback tức thì khi mô phỏng chưa về; số chính thức lấy từ backend.
  const interest = sim?.maturityInterest
    ?? (product && amount > 0 ? estimateInterest(amount, product.annualRatePercent, product.termDays) : 0);
  const maturityDate = sim?.maturityDate ?? (product ? addDays(start, product.termDays) : null);
  const payout = sim?.maturityPayout ?? amount + interest;
  const demandRate = sim?.demandRatePercent ?? 0.5;
  const err = open.error instanceof ApiError ? open.error : null;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Mở gói tiết kiệm</h1>
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1 space-y-3">
          <p className="text-sm font-medium">1. Chọn kỳ hạn</p>
          {products.isPending && <TableSkeleton rows={3} />}
          {products.isError && <p role="alert" className="text-sm text-danger">Không tải được danh sách sản phẩm. Tải lại trang để thử lại.</p>}
          {products.data?.map((p) => (
            <label key={p.code} className={`flex cursor-pointer items-center transition-colors gap-3.5 rounded-xl border bg-surface px-5 py-4 ${code === p.code ? "border-2 border-grow" : "border-line"}`}>
              <input type="radio" name="product" checked={code === p.code} onChange={() => setCode(p.code)} />
              <span className="flex-1"><b className="font-semibold">{p.name}</b><br /><span className="text-[13px] text-muted">{p.termDays} ngày, gửi {formatVnd(p.minAmount)} đến {formatVnd(p.maxAmount)}</span></span>
              <span className="text-right"><b className="text-2xl text-grow">{p.annualRatePercent}%</b><br />
                <span className="text-xs text-muted">Lãi 10 triệu: {formatVnd(estimateInterest(10_000_000, p.annualRatePercent, p.termDays))}</span></span>
            </label>))}
          <p className="pt-2 text-sm font-medium">2. Nhập số tiền và chọn cách xử lý khi đáo hạn</p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <label className="flex-1 text-[13px] text-muted">Số tiền gửi
              <input inputMode="numeric" placeholder="10.000.000" value={amount ? new Intl.NumberFormat("vi-VN").format(amount) : ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")))} className={`${input} num mt-1.5 text-xl text-ink`} />
              <span className="text-xs">Số dư khả dụng {wallet.data ? formatVnd(wallet.data.available) : "…"}</span>
              {outOfRange && <span role="alert" className="block text-xs text-danger">Số tiền phải từ {formatVnd(product!.minAmount)} đến {formatVnd(product!.maxAmount)}</span>}
              {tooMuch && !outOfRange && <span role="alert" className="block text-xs text-danger">Số dư không đủ. <Link href="/payments" className="underline">Nạp thêm tiền</Link></span>}
            </label>
            <label className="flex-1 text-[13px] text-muted">Khi đáo hạn
              <select value={option} onChange={(e) => setOption(e.target.value as MaturityOption)} className={`${input} mt-1.5 text-ink`}>
                {(Object.keys(optionLabel) as MaturityOption[]).map((o) => <option key={o} value={o}>{optionLabel[o]}</option>)}</select>
              <span className="text-xs">Đổi được bất cứ lúc nào trước ngày đáo hạn</span>
            </label>
          </div>
        </div>
        <aside className={`${card} self-start lg:w-96`}>
          <h2 className="mb-2 text-[17px] font-semibold">Tóm tắt gói</h2>
          <Row label="Sản phẩm" value={product?.name ?? "Chưa chọn"} />
          <Row label="Lãi suất (chốt khi mở)" value={product ? `${product.annualRatePercent}%/năm` : "…"} />
          <Row label="Ngày bắt đầu" value={formatDate(start)} />
          <Row label="Ngày đáo hạn" value={maturityDate ? formatDate(maturityDate) : "…"} />
          <Row label="Tiền gốc" value={formatVnd(amount)} />
          <Row label="Lãi dự kiến" value={formatVnd(interest)} />
          {sim?.earlyWithdrawalAvailable && sim.earlyWithdrawalPayout != null && (
            <Row label={`Nếu rút trước hạn (${demandRate}%/năm)`} value={formatVnd(sim.earlyWithdrawalPayout)} />
          )}
          <div className="flex justify-between border-t-2 border-ink pb-4 pt-3.5"><span>Nhận về khi đáo hạn</span><b className="num text-xl text-grow">{formatVnd(payout)}</b></div>
          {err && <p role="alert" className="mb-3 text-sm text-danger">{err.status === 422 ? "Số dư không đủ hoặc sản phẩm đã ngừng bán" : err.message}</p>}
          <button disabled={!ok} onClick={() => open.mutate()} className={`${btnDark} w-full !py-3`}><Busy on={open.isPending}>{open.isPending ? "Đang mở gói" : "Mở gói tiết kiệm"}</Busy></button>
          <p className="mt-2.5 text-xs leading-relaxed text-muted">Rút trước hạn được hoàn đủ gốc, lãi chỉ tính {demandRate}%/năm cho số ngày đã gửi.</p>
        </aside>
      </div>
    </div>
  );
}
