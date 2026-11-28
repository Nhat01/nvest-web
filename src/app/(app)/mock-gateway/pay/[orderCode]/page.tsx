"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatVnd } from "@/lib/format";
import { Busy, Chip, ErrorNote, btnDark, btnLight, card } from "@/components/ui";
import type { Payment } from "@/lib/types";

/** Trang cổng thanh toán GIẢ, chỉ chạy được khi backend bật profile dev. Cổng thật sẽ do nhà cung cấp hiển thị. */
export default function MockGatewayPay() {
  const { orderCode } = useParams<{ orderCode: string }>();
  const qc = useQueryClient();
  const router = useRouter();
  const pay = useMutation({
    mutationFn: (result: "SUCCEEDED" | "FAILED") => api<Payment>(`/api/dev/deposits/${orderCode}/simulate`, { method: "POST", body: { result } }),
    onSuccess: () => ["wallet", "payments", "statement"].forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
  // Sau khi có kết quả, tự về trang chủ (thành công) hoặc trang nạp tiền (đã hủy) sau 2 giây.
  const target = pay.data?.status === "SUCCEEDED" ? "/" : "/payments";
  useEffect(() => {
    if (!pay.isSuccess) return;
    const t = setTimeout(() => router.replace(target), 2000);
    return () => clearTimeout(t);
  }, [pay.isSuccess, target, router]);

  return (
    <div className="mx-auto max-w-md space-y-4 pt-8">
      <div className={`${card} space-y-4`}>
        <div className="flex items-center justify-between"><h1 className="text-xl font-semibold">Cổng thanh toán giả lập</h1><Chip tone="wait">Chỉ dành cho dev</Chip></div>
        <p className="text-sm text-muted">Đơn <b className="text-ink">{orderCode}</b>. Chọn kết quả để giả lập việc khách hàng thanh toán.</p>
        {pay.isSuccess ? (
          <div role="status" className="space-y-3">
            <p className="text-sm">{pay.data.status === "SUCCEEDED" ? `Đã nạp ${formatVnd(pay.data.amount)} vào ví.` : "Đơn đã bị hủy, không có tiền vào ví."}</p>
            <p className="text-xs text-muted">Đang chuyển {target === "/" ? "về trang chủ" : "về trang nạp tiền"}…</p>
            <Link href={target} className={btnDark}>{target === "/" ? "Về trang chủ ngay" : "Về trang nạp tiền"}</Link>
          </div>
        ) : (
          <div className="flex gap-3">
            <button disabled={pay.isPending} onClick={() => pay.mutate("SUCCEEDED")} className={btnDark}><Busy on={pay.isPending}>Thanh toán thành công</Busy></button>
            <button disabled={pay.isPending} onClick={() => pay.mutate("FAILED")} className={btnLight}>Hủy thanh toán</button>
          </div>)}
        <ErrorNote error={pay.error} />
      </div>
    </div>
  );
}
