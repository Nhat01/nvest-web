"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, newIdempotencyKey } from "@/lib/api";
import { addDays, estimateInterest, formatDate, formatVnd, todayVn } from "@/lib/format";
import { optionLabel } from "@/lib/labels";
import { Busy, Row, TableSkeleton, btnPrimary, card, input, Chip, ErrorNote } from "@/components/ui";
import type { Balance, MaturityOption, Product, SavingsAccount, SavingsSimulation } from "@/lib/types";
import { Check, Info, ShieldCheck, Sparkles, ArrowLeft, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

export default function NewSavings() {
  const router = useRouter();
  const qc = useQueryClient();
  const products = useQuery({ queryKey: ["products"], queryFn: () => api<Product[]>("/api/savings/products") });
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });

  const [code, setCode] = useState("");
  const [amount, setAmount] = useState(0);
  const [option, setOption] = useState<MaturityOption>("PAYOUT_ALL");
  const start = todayVn();

  // Auto-select first product once loaded
  useEffect(() => {
    if (products.data?.length && !code) {
      setCode(products.data[0].code);
    }
  }, [products.data, code]);

  const product = products.data?.find((p) => p.code === code);
  const [debouncedAmount, setDebouncedAmount] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedAmount(amount), 300);
    return () => clearTimeout(t);
  }, [amount]);

  const canSimulate = !!product && amount > 0 && amount >= product.minAmount && amount <= product.maxAmount;
  const simulation = useQuery({
    queryKey: ["simulation", "product", code, debouncedAmount, start],
    enabled: canSimulate && debouncedAmount === amount,
    queryFn: () => api<SavingsSimulation>(
      `/api/savings/products/${code}/simulation?amount=${debouncedAmount}&startDate=${start}`),
  });

  const key = useMemo(() => newIdempotencyKey(), [code, amount, option]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = useMutation({
    mutationFn: () => api<SavingsAccount>("/api/savings", { method: "POST", idempotencyKey: key, body: { productCode: code, amount, maturityOption: option } }),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ["wallet"] });
      qc.invalidateQueries({ queryKey: ["savings"] });
      router.replace(`/savings/${a.id}`);
    },
  });

  const outOfRange = !!product && amount > 0 && (amount < product.minAmount || amount > product.maxAmount);
  const tooMuch = !!wallet.data && amount > wallet.data.available;
  const ok = !!product && amount > 0 && !outOfRange && !tooMuch && !open.isPending;

  const sim = simulation.data;
  const interest = sim?.maturityInterest
    ?? (product && amount > 0 ? estimateInterest(amount, product.annualRatePercent, product.termDays) : 0);
  const maturityDate = sim?.maturityDate ?? (product ? addDays(start, product.termDays) : null);
  const payout = sim?.maturityPayout ?? amount + interest;
  const demandRate = sim?.demandRatePercent ?? 0.5;
  const err = open.error instanceof ApiError ? open.error : null;

  const quickAmounts = [5_000_000, 10_000_000, 50_000_000, 100_000_000];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/savings" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:text-slate-900 transition-colors">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mở gói tiết kiệm mới</h1>
          <p className="text-sm text-slate-500 font-medium">Lựa chọn kỳ hạn phù hợp và tính toán lợi nhuận tức thì</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Column: Form Steps */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Select Product */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">1</span>
              <h2 className="text-base font-bold text-slate-900">Chọn sản phẩm & Kỳ hạn</h2>
            </div>

            {products.isPending && <TableSkeleton rows={3} />}
            {products.isError && <ErrorNote error={products.error} />}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {products.data?.map((p) => {
                const isSelected = code === p.code;
                return (
                  <label
                    key={p.code}
                    className={cn(
                      "relative flex cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-all",
                      isSelected
                        ? "border-2 border-primary bg-blue-50/30 shadow-md shadow-primary/5"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    )}
                  >
                    <input type="radio" name="product" className="sr-only" checked={isSelected} onChange={() => setCode(p.code)} />
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{p.termDays} ngày</span>
                        <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                      </div>
                      <div className={cn(
                        "size-5 rounded-full border grid place-items-center transition-colors",
                        isSelected ? "bg-primary border-primary text-white" : "border-slate-300 bg-white"
                      )}>
                        {isSelected && <Check className="size-3.5 stroke-[3]" />}
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-500 font-medium">Lãi suất năm</span>
                      <span className="text-2xl font-black text-emerald-600">{p.annualRatePercent}%</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 2: Amount */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">2</span>
                <h2 className="text-base font-bold text-slate-900">Số tiền gửi</h2>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Wallet className="size-3.5" />
                <span>Khả dụng: <b className="text-slate-900">{wallet.data ? formatVnd(wallet.data.available) : "..."}</b></span>
              </div>
            </div>

            <div className={card}>
              <div className="relative">
                <input
                  inputMode="numeric"
                  placeholder="0"
                  value={amount ? new Intl.NumberFormat("vi-VN").format(amount) : ""}
                  onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")))}
                  className={cn(input, "num text-3xl font-black py-4 pr-16 text-slate-900")}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">VND</span>
              </div>

              {/* Quick Select Pills */}
              <div className="mt-4 flex flex-wrap gap-2">
                {quickAmounts.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmount(val)}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-primary hover:text-white transition-colors"
                  >
                    +{val / 1_000_000}tr
                  </button>
                ))}
                {wallet.data && wallet.data.available > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(wallet.data.available)}
                    className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                  >
                    Tất cả số dư
                  </button>
                )}
              </div>

              {/* Validation Messages */}
              {outOfRange && (
                <p role="alert" className="mt-3 text-xs font-semibold text-red-600 flex items-center gap-1.5">
                  <Info className="size-3.5" /> Số tiền phải nằm trong khoảng từ {formatVnd(product!.minAmount)} đến {formatVnd(product!.maxAmount)}.
                </p>
              )}
              {tooMuch && !outOfRange && (
                <p role="alert" className="mt-3 text-xs font-semibold text-red-600 flex items-center gap-1.5">
                  <Info className="size-3.5" /> Số dư ví không đủ. <Link href="/payments" className="underline font-bold text-primary ml-1">Nạp thêm tiền ngay</Link>
                </p>
              )}
            </div>
          </section>

          {/* Step 3: Maturity Option */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">3</span>
              <h2 className="text-base font-bold text-slate-900">Phương thức đáo hạn</h2>
            </div>

            <div className={card}>
              <select
                value={option}
                onChange={(e) => setOption(e.target.value as MaturityOption)}
                className={cn(input, "font-semibold text-slate-900 py-3")}
              >
                {(Object.keys(optionLabel) as MaturityOption[]).map((o) => (
                  <option key={o} value={o}>{optionLabel[o]}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-amber-500" />
                Bạn có thể thay đổi tùy chọn này bất kỳ lúc nào trước ngày đáo hạn.
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Live Summary Card */}
        <aside className={`${card} lg:col-span-5 sticky top-6 border-slate-200/90 shadow-lg shadow-slate-200/50`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="text-lg font-bold text-slate-900">Chi tiết dự kiến</h2>
            <Chip tone="primary">Tự động tính</Chip>
          </div>

          <div className="space-y-1">
            <Row label="Sản phẩm" value={product?.name ?? "Chưa chọn"} />
            <Row label="Lãi suất cam kết" value={product ? `${product.annualRatePercent}%/năm` : "—"} highlight />
            <Row label="Ngày bắt đầu" value={formatDate(start)} />
            <Row label="Ngày đáo hạn" value={maturityDate ? formatDate(maturityDate) : "—"} />
            <Row label="Số tiền gốc" value={formatVnd(amount)} />
            <Row label="Tiền lãi dự kiến" value={formatVnd(interest)} highlight />

            {sim?.earlyWithdrawalAvailable && sim.earlyWithdrawalPayout != null && (
              <Row label={`Nếu rút sớm (${demandRate}%/năm)`} value={formatVnd(sim.earlyWithdrawalPayout)} />
            )}
          </div>

          <div className="mt-6 rounded-2xl bg-slate-900 p-5 text-white">
            <p className="text-xs font-medium text-slate-400">Tổng nhận về khi đáo hạn</p>
            <p className="num mt-1 text-3xl font-black text-emerald-400 tracking-tight">{formatVnd(payout)}</p>
          </div>

          {err && (
            <div className="mt-4">
              <ErrorNote error={err.status === 422 ? new Error("Số dư không đủ hoặc sản phẩm đã ngừng mở mới.") : err} />
            </div>
          )}

          <button
            disabled={!ok}
            onClick={() => open.mutate()}
            className={cn(btnPrimary, "w-full mt-6 py-4 text-base shadow-lg shadow-primary/20")}
          >
            <Busy on={open.isPending}>
              {open.isPending ? "Đang khởi tạo sổ..." : "Xác nhận mở tiết kiệm"}
            </Busy>
          </button>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500 font-medium">
            <ShieldCheck className="size-4 text-emerald-600" />
            <span>Bảo mật & Bảo toàn 100% tiền gốc khi rút trước hạn</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
