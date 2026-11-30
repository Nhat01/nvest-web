"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, newIdempotencyKey } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { paymentStatusLabel } from "@/lib/labels";
import { Busy, Chip, ErrorNote, TableSkeleton, btnDark, btnPrimary, card, input, paymentTone, td, th } from "@/components/ui";
import type { Balance, Payment } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, ShieldCheck, Wallet, RefreshCw, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const LIMIT = { min: 10_000, max: 100_000_000 };
const QUICK = [500_000, 1_000_000, 5_000_000, 10_000_000];

function Payments() {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"deposit" | "withdraw">(useSearchParams().get("tab") === "withdraw" ? "withdraw" : "deposit");
  const [amount, setAmount] = useState(0);
  const [notice, setNotice] = useState("");
  const [pollingId, setPollingId] = useState<number | null>(null);

  const wallet = useQuery({ queryKey: ["wallet"], queryFn: () => api<Balance>("/api/wallet") });
  const list = useQuery({ queryKey: ["payments", 20], queryFn: () => api<Payment[]>("/api/payments?size=20") });
  const key = useMemo(() => newIdempotencyKey(), [tab, amount]); // eslint-disable-line react-hooks/exhaustive-deps
  const refresh = () => ["wallet", "payments", "statement"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const polled = useQuery({
    queryKey: ["payment", pollingId],
    enabled: pollingId != null,
    refetchInterval: (q) => {
      const p = q.state.data as Payment | undefined;
      return p && (p.status === "PENDING" || p.status === "UNKNOWN") ? 4000 : false;
    },
    queryFn: () => api<Payment>(`/api/payments/${pollingId}`),
  });

  useEffect(() => {
    const p = polled.data;
    if (!p || p.status === "PENDING" || p.status === "UNKNOWN") return;
    refresh();
    setPollingId(null);
    setNotice(p.status === "SUCCEEDED" ? "Rút tiền thành công về tài khoản ngân hàng." : "Cổng thanh toán từ chối lệnh rút, tiền đã được hoàn lại vào ví.");
  }, [polled.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useMutation({
    mutationFn: () => api<Payment>(tab === "deposit" ? "/api/deposits" : "/api/withdrawals", { method: "POST", idempotencyKey: key, body: { amount } }),
    onSuccess: (p) => {
      refresh(); setNotice("");
      if (p.direction === "DEPOSIT" && p.checkoutUrl) {
        const u = new URL(p.checkoutUrl, location.origin);
        if (u.origin === location.origin) router.push(u.pathname); else location.href = u.href;
      } else if (p.status === "SUCCEEDED") setNotice("Rút tiền thành công.");
      else if (p.status === "FAILED") setNotice("Cổng thanh toán từ chối lệnh rút, tiền đã được hoàn lại ví.");
      else { setNotice("Lệnh rút đang được xử lý an toàn bởi hệ thống."); setPollingId(p.id); }
      setAmount(0);
    },
  });

  const devCredit = useMutation({
    mutationFn: () => api<Balance>("/api/dev/credit", { method: "POST", body: { amount } }),
    onSuccess: () => { refresh(); setNotice("Đã nạp thành công tiền ảo vào ví (Môi trường Dev)."); },
  });

  const bad = amount < LIMIT.min || amount > LIMIT.max || (tab === "withdraw" && !!wallet.data && amount > wallet.data.available);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Nạp & Rút tiền</h1>
        <p className="text-sm text-slate-500 font-medium">Thực hiện giao dịch nạp rút nhanh chóng, minh bạch và an toàn tuyệt đối</p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Form Section */}
        <section className={`${card} lg:col-span-5 space-y-6`}>
          {/* Tab Switcher */}
          <div className="flex gap-1.5 rounded-2xl bg-slate-100 p-1.5" role="tablist">
            {(["deposit", "withdraw"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => { setTab(t); setNotice(""); submit.reset(); devCredit.reset(); }}
                className={cn(
                  "flex-1 rounded-xl py-3 text-sm font-bold transition-all",
                  tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                )}
              >
                {t === "deposit" ? "Nạp tiền vào ví" : "Rút tiền về ngân hàng"}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Số tiền giao dịch</label>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Wallet className="size-3.5" />
                <span>Khả dụng: <b className="text-slate-900">{wallet.data ? formatVnd(wallet.data.available) : "..."}</b></span>
              </div>
            </div>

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

            <p className="text-xs text-slate-500 font-medium">
              Giao dịch từ {formatVnd(LIMIT.min)} đến {formatVnd(LIMIT.max)} mỗi lần.
            </p>
          </div>

          {/* Quick Amounts */}
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAmount(q)}
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-primary hover:text-white transition-colors"
              >
                +{formatVnd(q)}
              </button>
            ))}
          </div>

          <button
            disabled={bad || submit.isPending}
            onClick={() => submit.mutate()}
            className={cn(btnPrimary, "w-full py-4 text-base shadow-lg shadow-primary/20")}
          >
            <Busy on={submit.isPending}>
              {submit.isPending ? "Đang xử lý giao dịch..." : tab === "deposit" ? "Tiếp tục thanh toán" : "Xác nhận rút tiền"}
            </Busy>
          </button>

          {process.env.NODE_ENV === "development" && tab === "deposit" && (
            <button
              type="button"
              onClick={() => devCredit.mutate()}
              disabled={bad || devCredit.isPending}
              className="w-full rounded-xl border border-dashed border-slate-300 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="size-3.5" /> Nạp tiền ảo thử nghiệm (Dev Mode)
            </button>
          )}

          <ErrorNote error={submit.error} />
          <ErrorNote error={devCredit.error} />

          {notice && (
            <div role="status" className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 font-medium flex items-start gap-3">
              <CheckCircle2 className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <p>{notice}</p>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 font-medium pt-2 border-t border-slate-100">
            <ShieldCheck className="size-4 text-emerald-600" />
            <span>Mã hóa chuẩn SSL & Xác thực đa lớp</span>
          </div>
        </section>

        {/* Right History Table Section */}
        <section className={`${card} lg:col-span-7 overflow-hidden`}>
          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Lịch sử nạp & rút gần đây</h2>
              <p className="text-xs text-slate-500 font-medium">Trạng thái giao dịch cập nhật trực tiếp</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            {list.isPending && <TableSkeleton rows={5} />}
            {list.isError && <p role="alert" className="text-red-500 font-medium py-4">Không thể tải lịch sử giao dịch.</p>}
            {list.data?.length === 0 && (
              <div className="text-center py-12 text-slate-500 font-medium">Chưa có giao dịch nạp rút nào được thực hiện.</div>
            )}

            {!!list.data?.length && (
              <table className="w-full">
                <thead>
                  <tr>
                    {["Thời gian", "Hình thức", "Số tiền", "Trạng thái"].map((h) => (
                      <th key={h} className={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {list.data.map((p) => (
                    <tr key={p.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className={td}>
                        <span className="font-semibold text-slate-800">{formatDateTime(p.createdAt)}</span>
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
                      <td className={cn(td, "font-bold text-base", p.direction === "DEPOSIT" ? "text-emerald-600" : "text-slate-900")}>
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
        </section>
      </div>
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense>
      <Payments />
    </Suspense>
  );
}
