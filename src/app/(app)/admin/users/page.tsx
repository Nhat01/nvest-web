"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { userStatusLabel } from "@/lib/labels";
import { Chip, ErrorNote, TableSkeleton, btnLight, card, input, td, th } from "@/components/ui";
import type { AdminUser, Page, UserStatus } from "@/lib/types";

const SIZE = 20;

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | UserStatus>("");

  // Hoãn tìm kiếm để không gọi API theo từng phím gõ.
  useEffect(() => {
    const t = setTimeout(() => { setQ(qInput.trim()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  const list = useQuery({
    queryKey: ["admin", "users", page, q, status],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), size: String(SIZE) });
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      return api<Page<AdminUser>>(`/api/admin/users?${params}`);
    },
  });

  const [pending, setPending] = useState<{ id: number; lock: boolean } | null>(null);
  const [reason, setReason] = useState("");
  const act = useMutation({
    mutationFn: ({ id, lock, reason }: { id: number; lock: boolean; reason: string }) =>
      api<AdminUser>(`/api/admin/users/${id}/${lock ? "lock" : "unlock"}`, {
        method: "POST",
        body: reason.trim() ? { reason: reason.trim() } : {},
      }),
    onSuccess: () => {
      setPending(null); setReason("");
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      qc.invalidateQueries({ queryKey: ["admin", "audit"] });
    },
  });

  const data = list.data;
  return (
    <section className={`${card} space-y-3`}>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Tìm theo email" aria-label="Tìm theo email" className={input} />
        <select value={status} onChange={(e) => { setStatus(e.target.value as "" | UserStatus); setPage(0); }} aria-label="Lọc trạng thái" className={`${input} sm:w-56`}>
          <option value="">Mọi trạng thái</option>
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </select>
      </div>
      <ErrorNote error={act.error} />
      {list.isPending && <TableSkeleton rows={5} />}
      {list.isError && <p role="alert" className="text-danger">Không tải được danh sách người dùng.</p>}
      {data?.items.length === 0 && <p className="text-sm text-muted">Không tìm thấy người dùng nào.</p>}
      {!!data?.items.length && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead><tr>{["Email", "Họ tên", "Vai trò", "Trạng thái", "Xác thực", "Ngày tạo", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{data.items.map((u) => (
              <tr key={u.id}>
                <td className={td}>{u.email}</td>
                <td className={td}>{u.fullName}</td>
                <td className={td}><Chip tone={u.role === "ADMIN" ? "ok" : "neutral"}>{u.role}</Chip></td>
                <td className={td}><Chip tone={u.status === "ACTIVE" ? "ok" : "bad"}>{userStatusLabel[u.status]}</Chip></td>
                <td className={`${td} text-muted`}>{u.emailVerified ? "Đã xác thực" : "Chưa"}</td>
                <td className={`${td} text-muted`}>{formatDate(u.createdAt)}</td>
                <td className={`${td} whitespace-nowrap`}>
                  {pending?.id === u.id ? (
                    <span className="flex flex-wrap items-center gap-1.5">
                      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do (tuỳ chọn)" aria-label="Lý do" maxLength={255} className="w-40 rounded border border-line px-2 py-1" />
                      <button onClick={() => act.mutate({ id: u.id, lock: pending.lock, reason })} disabled={act.isPending}
                        className={pending.lock ? "text-danger underline" : "text-grow underline"}>{pending.lock ? "Khóa" : "Mở khóa"}</button>
                      <button onClick={() => setPending(null)} className="text-muted underline">Hủy</button>
                    </span>
                  ) : (
                    <button onClick={() => { setPending({ id: u.id, lock: u.status === "ACTIVE" }); setReason(""); }}
                      className={u.status === "ACTIVE" ? "text-danger underline" : "text-grow underline"}>
                      {u.status === "ACTIVE" ? "Khóa" : "Mở khóa"}
                    </button>
                  )}
                </td>
              </tr>))}</tbody>
          </table>
        </div>)}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={!data?.hasPrevious} onClick={() => setPage((p) => Math.max(0, p - 1))} className={`${btnLight} disabled:opacity-50`}>Trang trước</button>
        <span className="text-sm text-muted">Trang {data ? data.page + 1 : page + 1}{data && data.totalPages > 0 ? `/${data.totalPages}` : ""}{data ? ` · ${data.totalItems} người dùng` : ""}</span>
        <button disabled={!data?.hasNext} onClick={() => setPage((p) => p + 1)} className={`${btnLight} disabled:opacity-50`}>Trang sau</button>
      </div>
    </section>
  );
}
