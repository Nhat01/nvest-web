"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { daysBetween, estimateInterest, formatDate, formatVnd, todayVn } from "@/lib/format";
import { fallbackLabel, optionLabel, statusLabel } from "@/lib/labels";
import { Bar, Busy, Chip, Kpi, PageSkeleton, Row, Spinner, card, input, btnPrimary, btnLight, ErrorNote } from "@/components/ui";
import type { MaturityOption, SavingsAccount, SavingsSimulation, Settlement } from "@/lib/types";
import { ArrowLeft, Landmark, TrendingUp, Calendar, AlertTriangle, ShieldCheck, History, Info, CheckCircle2, ChevronRight, XCircle, LockKeyhole as Lock } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function SavingsDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState<Settlement | null>(null);

  const { data: a, isPending, isError } = useQuery({
    queryKey: ["savings", id],
    queryFn: () => api<SavingsAccount>(`/api/savings/${id}`),
  });

  const simulation = useQuery({
    queryKey: ["savings", id, "early-simulation"],
    enabled: a?.status === "ACTIVE",
    queryFn: () => api<SavingsSimulation>(`/api/savings/${id}/early-withdrawal-simulation`),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["savings"] });
    qc.invalidateQueries({ queryKey: ["wallet"] });
  };

  const changeOption = useMutation({
    mutationFn: (maturityOption: MaturityOption) => api<SavingsAccount>(`/api/savings/${id}/maturity-option`, { method: "PATCH", body: { maturityOption } }),
    onSuccess: refresh,
  });

  const withdraw = useMutation({
    mutationFn: () => api<Settlement>(`/api/savings/${id}/early-withdrawal`, { method: "POST" }),
    onSuccess: (s) => {
      setReceipt(s);
      setConfirming(false);
      refresh();
    },
  });

  if (isPending) return <PageSkeleton />;
  if (isError || !a) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="size-16 rounded-full bg-red-50 text-red-500 grid place-items-center mb-4">
          <AlertTriangle className="size-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Không tìm thấy gói tiết kiệm</h2>
        <p className="text-sm text-slate-500 mb-6 max-w-xs">Gói này có thể không tồn tại hoặc bạn không có quyền truy cập.</p>
        <button onClick={() => router.back()} className={btnLight}>Quay lại danh sách</button>
      </div>
    );
  }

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

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6 max-w-6xl mx-auto"
    >
      {/* Header with breadcrumbs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-wider hover:underline">
            <ArrowLeft className="size-3.5" /> Trở về danh sách
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{a.productName}</h1>
            <Chip tone={a.status === "ACTIVE" ? "ok" : "neutral"} className="px-3 py-1 text-sm font-bold">
              {statusLabel[a.status]}
            </Chip>
          </div>
          <p className="text-sm text-slate-500 font-medium flex items-center gap-2">
            <span>Mã gói: <b className="text-slate-900">#{a.id}</b></span>
            {a.parentId && <span className="flex items-center gap-2">| <History className="size-3.5" /> Tái gửi từ #{a.parentId}</span>}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Số tiền gốc đã gửi</p>
          <p className="num text-4xl font-black text-slate-900 tracking-tighter">{formatVnd(a.principal)}</p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div variants={itemVariants}>
          <Kpi
            label="Lãi suất đã chốt"
            value={`${a.annualRatePercent}%/năm`}
            sub="Cố định suốt kỳ hạn"
            icon={<Landmark className="size-4" />}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <Kpi
            label="Lãi đã tích lũy"
            value={formatVnd(a.accruedInterest ?? 0)}
            sub="Dự kiến đến hết hôm qua"
            tone="grow"
            icon={<TrendingUp className="size-4" />}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <Kpi
            label="Lãi khi đáo hạn"
            value={formatVnd(full)}
            sub={`Tổng nhận: ${formatVnd(payout)}`}
            tone="primary"
            icon={<CheckCircle2 className="size-4" />}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <Kpi
            label="Thời gian còn lại"
            value={`${daysLeft} ngày`}
            sub={`Đáo hạn: ${formatDate(a.maturityDate)}`}
            icon={<Calendar className="size-4" />}
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Progress & Management */}
        <motion.section variants={itemVariants} className={`${card} lg:col-span-7 flex flex-col justify-between`}>
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              Tiến độ kỳ hạn
              <Info className="size-4 text-slate-400" />
            </h3>
            <p className="text-xs text-slate-500 font-medium">Chi tiết thời gian và phương thức thanh toán</p>
          </div>

          <div className="space-y-8">
            <div className="space-y-3">
              <Bar pct={(held / a.termDays) * 100} h="h-3" color="bg-primary shadow-sm" />
              <div className="flex justify-between text-xs font-bold uppercase tracking-tight">
                <div className="text-slate-400">
                  <p>Ngày mở</p>
                  <p className="text-slate-900 mt-1">{formatDate(a.startDate)}</p>
                </div>
                <div className="text-center text-primary bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                   {Math.min(held, a.termDays)} / {a.termDays} ngày đã trôi qua
                </div>
                <div className="text-right text-slate-400">
                  <p>Ngày đáo hạn</p>
                  <p className="text-slate-900 mt-1">{formatDate(a.maturityDate)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-1 bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <Row label="Số ngày đã gửi (tròn ngày)" value={`${held} ngày`} />
              <Row label="Phương thức khi đáo hạn" value={optionLabel[a.maturityOption]} />
              <Row label="Kỳ tái gửi tiếp theo" value="Áp dụng lãi suất hiện hành" />
              <Row label="Trạng thái sổ" value={statusLabel[a.status]} highlight={a.status === "ACTIVE"} />
            </div>

            {editable && (
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <label className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  Thay đổi cách thức xử lý khi đáo hạn
                </label>
                <div className="flex gap-3">
                  <select
                    value={a.maturityOption}
                    disabled={changeOption.isPending}
                    onChange={(ev) => changeOption.mutate(ev.target.value as MaturityOption)}
                    className={cn(input, "flex-1 font-semibold text-slate-900")}
                  >
                    {(Object.keys(optionLabel) as MaturityOption[]).map((o) => (
                      <option key={o} value={o}>{optionLabel[o]}</option>
                    ))}
                  </select>
                  {changeOption.isPending && (
                    <div className="flex items-center px-4 rounded-xl bg-blue-50">
                      <Spinner className="size-4 text-primary" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium italic">
                  * Thay đổi có hiệu lực tức thì cho kỳ đáo hạn tiếp theo.
                </p>
              </div>
            )}

            {a.status === "ACTIVE" && !editable && (
              <div className="rounded-xl bg-amber-50 p-4 border border-amber-100 flex items-center gap-3">
                <Calendar className="size-5 text-amber-600" />
                <p className="text-xs text-amber-800 font-bold">
                  Sổ đã đến ngày đáo hạn và sẽ được hệ thống quyết toán tự động vào lúc 00:05 ngày mai.
                </p>
              </div>
            )}
          </div>
        </motion.section>

        {/* Withdrawal Section */}
        <motion.section
          variants={itemVariants}
          className={cn(
            card,
            "lg:col-span-5 self-start transition-all",
            editable ? "border-red-200/50 shadow-red-100/30" : "bg-slate-50/50"
          )}
        >
          {receipt ? (
            <div className="space-y-6">
              <div className="size-12 rounded-full bg-emerald-50 text-emerald-600 grid place-items-center">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Quyết toán thành công</h2>
                <p className="text-sm text-slate-500 font-medium mt-1">Sổ tiết kiệm đã được đóng và tiền đã về ví điện tử của bạn.</p>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-100 space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Tiền gốc hoàn lại</span>
                  <b className="num text-slate-900 font-bold">{formatVnd(receipt.principal)}</b>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Tiền lãi thực nhận</span>
                  <b className="num text-emerald-600 font-bold">+{formatVnd(receipt.interest)}</b>
                </div>
                <div className="pt-3 border-t border-slate-50 flex justify-between items-center">
                  <span className="text-slate-900 font-bold">Tổng cộng</span>
                  <b className="num text-2xl font-black text-slate-900">{formatVnd(receipt.principal + receipt.interest)}</b>
                </div>
              </div>

              {receipt.fallbackReason && (
                <div className="rounded-xl bg-blue-50 p-3 flex items-start gap-3">
                  <Info className="size-4 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-800 font-medium">{fallbackLabel[receipt.fallbackReason]}</p>
                </div>
              )}

              <Link href="/wallet" className={cn(btnPrimary, "w-full py-3")}>
                Xem số dư ví <ChevronRight className="size-4" />
              </Link>
            </div>
          ) : editable ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-red-600 flex items-center gap-2">
                  <AlertTriangle className="size-5" />
                  Rút trước kỳ hạn?
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Bạn có thể tất toán sớm để lấy lại tiền mặt ngay lập tức.</p>
              </div>

              <div className="bg-red-50/30 rounded-2xl p-5 border border-red-100 space-y-3">
                <p className="text-[13px] leading-relaxed text-slate-700">
                  Bạn nhận lại trọn vẹn <b className="text-slate-900">{formatVnd(a.principal)}</b> tiền gốc.
                  Tuy nhiên, lãi suất sẽ giảm về mức <b className="text-red-600 font-bold">{demandRate}%/năm</b> (lãi không kỳ hạn).
                </p>

                <div className="pt-3 space-y-1">
                  <Row label="Lãi dự kiến nếu rút hôm nay" value={formatVnd(early)} />
                  <Row label="Lãi nếu giữ đến đúng hạn" value={formatVnd(full)} />
                  <div className="flex justify-between text-[13px] pt-1">
                    <span className="text-red-600 font-bold italic">Bạn sẽ hụt mất lãi (uổng phí)</span>
                    <b className="num text-red-600 font-black">-{formatVnd(interestLoss)}</b>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                {!confirming ? (
                  <button
                    onClick={() => setConfirming(true)}
                    className="w-full rounded-xl bg-white border-2 border-red-200 py-3.5 text-sm font-bold text-red-600 hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                  >
                    Tôi muốn rút trước hạn
                  </button>
                ) : (
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-3"
                  >
                    <button
                      disabled={withdraw.isPending}
                      onClick={() => withdraw.mutate()}
                      className="w-full rounded-xl bg-red-600 py-4 text-sm font-bold text-white shadow-lg shadow-red-200 hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Busy on={withdraw.isPending}>
                        <XCircle className="size-4" /> Xác nhận đóng sổ ngay
                      </Busy>
                    </button>
                    <button
                      onClick={() => setConfirming(false)}
                      className="w-full py-2.5 text-sm font-bold text-slate-500 hover:text-slate-900"
                    >
                      Bỏ qua, tôi muốn giữ lại để lấy đủ lãi
                    </button>
                  </motion.div>
                )}
              </div>

              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                <ShieldCheck className="size-3" /> Bảo mật & Minh bạch tuyệt đối
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center space-y-3 opacity-60 grayscale">
              <div className="size-12 rounded-full bg-slate-100 text-slate-400 grid place-items-center">
                <Lock className="size-6" />
              </div>
              <p className="text-sm font-bold text-slate-500">Gói này không hỗ trợ <br />tất toán trước hạn tại thời điểm này.</p>
            </div>
          )}

          {e && (
            <div className="mt-4">
              <ErrorNote error={e.status === 409 ? new Error("Trạng thái sổ đã thay đổi hoặc đang được xử lý đối soát. Vui lòng làm mới trang.") : e} />
            </div>
          )}
        </motion.section>
      </div>
    </motion.div>
  );
}
