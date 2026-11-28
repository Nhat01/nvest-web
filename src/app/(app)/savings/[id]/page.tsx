"use client";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { daysBetween, estimateInterest, formatDate, formatVnd, todayVn } from "@/lib/format";
import { fallbackLabel, optionLabel, statusLabel } from "@/lib/labels";
import { Bar, Busy, Chip, Kpi, PageSkeleton, Row, Spinner, card, input } from "@/components/ui";
import type { MaturityOption, SavingsAccount, SavingsSimulation, Settlement } from "@/lib/types";

export default function SavingsDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState<Settlement | null>(null);
  const { data: a, isPending, isError } = useQuery({ queryKey: ["savings", id], queryFn: () => api<SavingsAccount>(`/api/savings/${id}`) });
  // Số liệu rút trước hạn lấy từ backend để khớp đúng R23/R24 (lãi không kỳ hạn, ngày đã gửi trọn vẹn).
  const simulation = useQuery({
    queryKey: ["savings", id, "early-simulation"],
    enabled: a?.status === "ACTIVE",
    queryFn: () => api<SavingsSimulation>(`/api/savings/${id}/early-withdrawal-simulation`),
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["savings"] }); qc.invalidateQueries({ queryKey: ["wallet"] }); };
  const changeOption = useMutation({ mutationFn: (maturityOption: MaturityOption) => api<SavingsAccount>(`/api/savings/${id}/maturity-option`, { method: "PATCH", body: { maturityOption } }), onSuccess: refresh });
  const withdraw = useMutation({ mutationFn: () => api<Settlement>(`/api/savings/${id}/early-withdrawal`, { method: "POST" }), onSuccess: (s) => { setReceipt(s); setConfirming(false); refresh(); } });

  if (isPending) return <PageSkeleton />;
  if (isError || !a) return <p role="alert" className="text-danger">Không tìm thấy gói này.</p>;
  const today = todayVn();
  const sim = a.status === "ACTIVE" ? simulation.data : undefined;
  const held = sim?.daysHeld ?? Math.max(0, daysBetween(a.startDate, today));
  const editable = a.status === "ACTIVE" && (sim ? sim.earlyWithdrawalAvailable : today < a.maturityDate);
  const full = sim?.maturityInterest ?? estimateInterest(a.principal, a.annualRatePercent, a.termDays);
  const payout = sim?.maturityPayout ?? a.principal + full;
  const early = sim?.earlyWithdrawalInterest ?? estimateInterest(a.principal, 0.5, held);
  const demandRate = sim?.demandRatePercent ?? 0.5;
  const interestLoss = sim?.interestLoss ?? Math.max(0, full - early);
  const daysLeft = sim?.daysRemaining ?? Math.max(0, daysBetween(today, a.maturityDate));
  const e = (withdraw.error ?? changeOption.error) as ApiError | null;

  return (
    <div className="space-y-5">
      <div><p className="text-sm text-muted">{a.productName}, kỳ {a.cycleNo} <Chip tone={a.status === "ACTIVE" ? "ok" : "neutral"}>{statusLabel[a.status]}</Chip></p>
        <h1 className="num mt-1.5 text-4xl font-semibold">{formatVnd(a.principal)}</h1></div>
      <div className="flex flex-col gap-3.5 sm:flex-row">
        <Kpi label="Lãi suất đã chốt" value={`${a.annualRatePercent}%/năm`} sub="Không đổi trong kỳ này" />
        <Kpi label="Lãi tạm tính" value={formatVnd(a.accruedInterest ?? 0)} sub="Đến hết hôm qua" tone="grow" />
        <Kpi label="Lãi khi đáo hạn" value={formatVnd(full)} sub={`Nhận về ${formatVnd(payout)}`} />
        <Kpi label="Còn lại" value={`${daysLeft} ngày`} sub={`Đáo hạn ${formatDate(a.maturityDate)}`} />
      </div>
      <div className="flex flex-col gap-5 lg:flex-row">
        <section className={`${card} flex-1`}>
          <h2 className="mb-3.5 text-[17px] font-semibold">Tiến độ kỳ hạn</h2>
          <Bar pct={(held / a.termDays) * 100} h="h-3" />
          <div className="mb-4 mt-2 flex justify-between text-[13px] text-muted"><span>Mở gói {formatDate(a.startDate)}</span><span>Hôm nay, ngày {Math.min(held, a.termDays)}/{a.termDays}</span><span>Đáo hạn {formatDate(a.maturityDate)}</span></div>
          <Row label="Khi đáo hạn" value={optionLabel[a.maturityOption]} />
          <Row label="Gói kỳ tiếp theo" value="Dùng lãi suất hiện hành của sản phẩm" />
          <Row label="Mã gói" value={`#${a.id}${a.parentId ? `, tái gửi từ #${a.parentId}` : ""}`} />
          {editable && <label className="mt-3.5 block text-[13px] text-muted">Đổi cách xử lý khi đáo hạn
            <select value={a.maturityOption} disabled={changeOption.isPending} onChange={(ev) => changeOption.mutate(ev.target.value as MaturityOption)} className={`${input} mt-1.5 text-ink`}>
              {(Object.keys(optionLabel) as MaturityOption[]).map((o) => <option key={o} value={o}>{optionLabel[o]}</option>)}</select>
            {changeOption.isPending && <span className="mt-1 flex items-center gap-1.5 text-xs"><Spinner className="size-3" />Đang lưu…</span>}</label>}
          {a.status === "ACTIVE" && !editable && <p className="mt-3 text-sm text-muted">Gói đã đến ngày đáo hạn và sẽ được quyết toán tự động lúc 00:05.</p>}
        </section>
        <section className={`${card} self-start lg:w-[400px] ${editable ? "border-danger" : ""}`}>
          {receipt ? (<div role="status"><h2 className="mb-1 text-[17px] font-semibold">Đã rút trước hạn</h2>
            <p className="num text-sm">Gốc {formatVnd(receipt.principal)} + lãi {formatVnd(receipt.interest)} đã về ví.</p>
            {receipt.fallbackReason && <p className="text-xs text-muted">{fallbackLabel[receipt.fallbackReason]}</p>}</div>
          ) : editable ? (<>
            <h2 className="mb-2 text-[17px] font-semibold">Rút trước hạn toàn bộ gói?</h2>
            <p className="mb-3 text-sm leading-relaxed">Bạn nhận lại đủ gốc {formatVnd(a.principal)}. Lãi chỉ tính {demandRate}%/năm cho {held} ngày đã gửi, thay vì {a.annualRatePercent}%/năm.</p>
            <Row label="Lãi nếu rút hôm nay" value={formatVnd(early)} /><Row label="Lãi nếu giữ đến hạn" value={formatVnd(full)} />
            <Row label="Chênh lệch lãi" value={formatVnd(interestLoss)} />
            <div className="mt-3.5 flex gap-2.5">
              <button disabled={withdraw.isPending} onClick={() => (confirming ? withdraw.mutate() : setConfirming(true))} className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
                <Busy on={withdraw.isPending}>{withdraw.isPending ? "Đang rút" : confirming ? "Xác nhận rút" : "Rút trước hạn"}</Busy></button>
              {confirming && <button onClick={() => setConfirming(false)} className="rounded-lg border border-line px-4 py-2.5 text-sm hover:bg-wash">Giữ gói</button>}
            </div></>
          ) : <p className="text-sm text-muted">Gói này không còn rút trước hạn được.</p>}
          {e && <p role="alert" className="mt-3 text-sm text-danger">{e.status === 409 ? "Gói đã đáo hạn hoặc đã xử lý, không thể thay đổi nữa" : e.message}</p>}
        </section>
      </div>
    </div>
  );
}
