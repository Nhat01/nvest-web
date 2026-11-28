"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, newIdempotencyKey } from "@/lib/api";
import { formatDateTime, formatVnd } from "@/lib/format";
import { paymentStatusLabel } from "@/lib/labels";
import { Busy, Chip, ErrorNote, TableSkeleton, btnDark, card, input, paymentTone, td, th } from "@/components/ui";
import type { Balance, Payment } from "@/lib/types";

const LIMIT = { min: 10_000, max: 100_000_000 };   // R27, R57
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

  // Lệnh rút PENDING/UNKNOWN do hệ thống đối soát: hỏi lại cho tới khi có kết quả rõ ràng (R30).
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
    setNotice(p.status === "SUCCEEDED"
      ? "Rút tiền thành công."
      : "Cổng thanh toán từ chối lệnh rút, tiền đã được hoàn lại ví.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polled.data]);

  const submit = useMutation({
    mutationFn: () => api<Payment>(tab === "deposit" ? "/api/deposits" : "/api/withdrawals", { method: "POST", idempotencyKey: key, body: { amount } }),
    onSuccess: (p) => {
      refresh(); setNotice("");
      if (p.direction === "DEPOSIT" && p.checkoutUrl) {   // sang trang cổng thanh toán; cổng giả nằm cùng origin
        const u = new URL(p.checkoutUrl, location.origin);
        if (u.origin === location.origin) router.push(u.pathname); else location.href = u.href;
      } else if (p.status === "SUCCEEDED") setNotice("Rút tiền thành công.");
      else if (p.status === "FAILED") setNotice("Cổng thanh toán từ chối lệnh rút, tiền đã được hoàn lại ví.");
      else { setNotice("Lệnh rút chưa có kết quả rõ ràng. Tiền đang được giữ an toàn và hệ thống sẽ tự đối soát, bạn không cần rút lại."); setPollingId(p.id); }
      setAmount(0);
    },
  });
  // CHỈ có ở môi trường dev: backend tạo tiền ảo để thử nhanh (profile dev).
  const devCredit = useMutation({
    mutationFn: () => api<Balance>("/api/dev/credit", { method: "POST", body: { amount } }),
    onSuccess: () => { refresh(); setNotice("Đã nạp tiền ảo vào ví (chỉ môi trường dev)."); },
  });
  const bad = amount < LIMIT.min || amount > LIMIT.max || (tab === "withdraw" && !!wallet.data && amount > wallet.data.available);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Nạp và rút</h1>
      <div className="flex flex-col gap-5 lg:flex-row">
        <section className={`${card} space-y-4 lg:w-[420px]`}>
          <div className="flex gap-1 rounded-lg bg-wash p-1" role="tablist">
            {(["deposit", "withdraw"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setNotice(""); submit.reset(); devCredit.reset(); }}
              className={`flex-1 rounded-md py-2 text-sm ${tab === t ? "bg-surface font-semibold" : "text-muted"}`}>{t === "deposit" ? "Nạp tiền" : "Rút tiền"}</button>)}
          </div>
          <label className="block text-[13px] text-muted">Số tiền
            <input inputMode="numeric" placeholder="1.000.000" value={amount ? new Intl.NumberFormat("vi-VN").format(amount) : ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")))} className={`${input} num mt-1.5 text-xl text-ink`} />
            <span className="text-xs">Từ {formatVnd(LIMIT.min)} đến {formatVnd(LIMIT.max)} mỗi lần{tab === "withdraw" && wallet.data ? `. Khả dụng ${formatVnd(wallet.data.available)}` : ""}</span>
          </label>
          <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} onClick={() => setAmount(q)} className="rounded-full border border-line px-3 py-1 text-xs hover:bg-wash">{formatVnd(q)}</button>)}</div>
          <button disabled={bad || submit.isPending} onClick={() => submit.mutate()} className={`${btnDark} w-full !py-3`}>
            <Busy on={submit.isPending}>{submit.isPending ? "Đang xử lý" : tab === "deposit" ? "Tiếp tục thanh toán" : "Rút tiền"}</Busy></button>
          {process.env.NODE_ENV === "development" && tab === "deposit" && (
            <button type="button" onClick={() => devCredit.mutate()} disabled={bad || devCredit.isPending}
              className="text-left text-xs text-muted underline disabled:opacity-50">
              Nạp tiền ảo (dev) {formatVnd(amount)}
            </button>
          )}
          <ErrorNote error={submit.error} />
          <ErrorNote error={devCredit.error} />
          {notice && <p role="status" className="rounded-lg bg-sunbg p-3 text-sm text-[#5b3f00]">{notice}</p>}
        </section>
        <section className={`${card} flex-1 overflow-x-auto`}>
          <h2 className="mb-3 text-[17px] font-semibold">Lịch sử giao dịch</h2>
          {list.isPending && <TableSkeleton rows={4} />}
          {list.isError && <p role="alert" className="text-danger">Không tải được lịch sử giao dịch.</p>}
          {list.data?.length === 0 && <p className="text-muted">Chưa có giao dịch nạp hoặc rút nào.</p>}
          {!!list.data?.length && <table className="w-full border-collapse"><thead><tr>{["Thời gian", "Loại", "Số tiền", "Trạng thái"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{list.data.map((p) => <tr key={p.id}><td className={td}>{formatDateTime(p.createdAt)}</td><td className={td}>{p.direction === "DEPOSIT" ? "Nạp tiền" : "Rút tiền"}</td>
              <td className={`${td} font-semibold`}>{formatVnd(p.amount)}</td><td className={td}><Chip tone={paymentTone(p.status)}>{paymentStatusLabel[p.status]}</Chip></td></tr>)}</tbody></table>}
        </section>
      </div>
    </div>
  );
}
export default function PaymentsPage() { return <Suspense><Payments /></Suspense>; }
