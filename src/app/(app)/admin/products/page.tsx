"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatVnd } from "@/lib/format";
import { Busy, Chip, ErrorNote, TableSkeleton, btnDark, card, input, td, th } from "@/components/ui";
import type { AdminProduct } from "@/lib/types";

const empty = { code: "", name: "", termDays: "", annualRatePercent: "", minAmount: "", maxAmount: "" };
const num = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));

export default function AdminProducts() {
  const { user } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const isAdmin = user?.role === "ADMIN";
  useEffect(() => { if (user && !isAdmin) router.replace("/"); }, [user, isAdmin, router]);

  const list = useQuery({ queryKey: ["admin-products"], enabled: isAdmin, queryFn: () => api<AdminProduct[]>("/api/admin/products") });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); qc.invalidateQueries({ queryKey: ["products"] }); };

  const [form, setForm] = useState(empty);
  const create = useMutation({
    mutationFn: () => api<AdminProduct>("/api/admin/products", { method: "POST", body: {
      code: form.code.trim().toUpperCase(), name: form.name.trim(), termDays: num(form.termDays),
      annualRatePercent: num(form.annualRatePercent), minAmount: num(form.minAmount), maxAmount: num(form.maxAmount) } }),
    onSuccess: () => { setForm(empty); refresh(); },
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [rate, setRate] = useState("");
  const changeRate = useMutation({
    mutationFn: (code: string) => api<AdminProduct>(`/api/admin/products/${code}/rate`, { method: "PUT", body: { annualRatePercent: num(rate) } }),
    onSuccess: () => { setEditing(null); refresh(); },
  });
  const [stopping, setStopping] = useState<string | null>(null);
  const stop = useMutation({
    mutationFn: (code: string) => api<AdminProduct>(`/api/admin/products/${code}/stop`, { method: "POST" }),
    onSuccess: () => { setStopping(null); refresh(); },
  });

  if (!isAdmin) return <p className="text-muted">Trang này chỉ dành cho quản trị viên.</p>;
  const fieldErr = create.error instanceof ApiError ? create.error.fields ?? {} : {};
  const f = (name: keyof typeof empty, label: string, hint?: string) => (
    <label className="block text-[13px] text-muted">{label}
      <input value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className={`${input} mt-1.5 text-ink`} />
      {(fieldErr[name] || hint) && <span className={`text-xs ${fieldErr[name] ? "text-danger" : ""}`}>{fieldErr[name] ?? hint}</span>}
    </label>);

  return (
    <div className="space-y-5">
      <h1 className="flex items-center gap-3 text-2xl font-semibold">Quản lý sản phẩm <Chip>Quản trị viên</Chip></h1>
      <div className="flex flex-col items-start gap-5 lg:flex-row">
        <section className={`${card} w-full flex-1 overflow-x-auto`}>
          {list.isPending && <TableSkeleton rows={4} />}
          {list.isError && <p role="alert" className="text-danger">Không tải được danh sách sản phẩm.</p>}
          <table className="w-full border-collapse"><thead><tr>{["Mã", "Sản phẩm", "Kỳ hạn", "Lãi suất", "Hạn mức", "Trạng thái", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{list.data?.map((p) => (
              <tr key={p.code}>
                <td className={`${td} font-semibold`}>{p.code}</td><td className={td}>{p.name}</td><td className={td}>{p.termDays} ngày</td>
                <td className={td}>{editing === p.code ? (
                  <span className="flex items-center gap-1.5"><input aria-label="Lãi suất mới" autoFocus value={rate} onChange={(e) => setRate(e.target.value)} className="w-16 rounded border border-line px-2 py-1" />%
                    <button onClick={() => changeRate.mutate(p.code)} disabled={changeRate.isPending} className="text-grow underline">Lưu</button>
                    <button onClick={() => setEditing(null)} className="text-muted underline">Hủy</button></span>
                ) : `${p.annualRatePercent}%`}</td>
                <td className={`${td} text-[13px]`}>{formatVnd(p.minAmount)} đến {formatVnd(p.maxAmount)}</td>
                <td className={td}><Chip tone={p.status === "ON_SALE" ? "ok" : "neutral"}>{p.status === "ON_SALE" ? "Đang bán" : "Đã ngừng bán"}</Chip></td>
                <td className={`${td} whitespace-nowrap`}>{p.status === "ON_SALE" && (stopping === p.code ? (
                  <span className="text-[13px]">Ngừng bán?{" "}
                    <button onClick={() => stop.mutate(p.code)} disabled={stop.isPending} className="text-danger underline">Xác nhận</button>{" "}
                    <button onClick={() => setStopping(null)} className="text-muted underline">Hủy</button></span>
                ) : <>
                  <button onClick={() => { setEditing(p.code); setRate(String(p.annualRatePercent)); changeRate.reset(); }} className="mr-3 text-[13px] text-grow underline">Sửa lãi suất</button>
                  <button onClick={() => setStopping(p.code)} className="text-[13px] text-danger underline">Ngừng bán</button></>)}</td>
              </tr>))}</tbody></table>
          <ErrorNote error={changeRate.error ?? stop.error} />
          <p className="mt-4 rounded-lg bg-wash p-3 text-[13px] leading-relaxed">Đổi lãi suất không ảnh hưởng gói đã mở, chỉ áp dụng cho gói mở mới và các kỳ tái gửi sau đó. Ngừng bán không ảnh hưởng gói đang chạy, nhưng các gói tái gửi sẽ được trả hết về ví.</p>
        </section>
        <section className={`${card} w-full space-y-3 lg:w-96`}>
          <h2 className="text-[17px] font-semibold">Tạo sản phẩm mới</h2>
          {f("code", "Mã", "3 đến 30 ký tự: A-Z, 0-9, gạch dưới")}{f("name", "Tên")}
          <div className="flex gap-2.5">{f("termDays", "Kỳ hạn (ngày)")}{f("annualRatePercent", "Lãi suất (%/năm)", "0 đến 20")}</div>
          <div className="flex gap-2.5">{f("minAmount", "Tối thiểu (₫)")}{f("maxAmount", "Tối đa (₫)")}</div>
          {create.error && !(create.error instanceof ApiError && create.error.fields) && <ErrorNote error={create.error} />}
          <button disabled={create.isPending} onClick={() => create.mutate()} className={`${btnDark} w-full !py-3`}><Busy on={create.isPending}>{create.isPending ? "Đang tạo" : "Tạo sản phẩm"}</Busy></button>
        </section>
      </div>
    </div>
  );
}
