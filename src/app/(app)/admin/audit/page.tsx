"use client";
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { adminActionLabel } from "@/lib/labels";
import { TableSkeleton, btnLight, card, input, td, th } from "@/components/ui";
import type { AdminAction, AdminAuditLog, Page } from "@/lib/types";

const SIZE = 20;
const ACTIONS = Object.keys(adminActionLabel) as AdminAction[];

export default function AdminAuditPage() {
  const [page, setPage] = useState(0);
  const [action, setAction] = useState<"" | AdminAction>("");
  const [targetInput, setTargetInput] = useState("");
  const [target, setTarget] = useState("");

  useEffect(() => {
    const t = setTimeout(() => { setTarget(targetInput.trim()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [targetInput]);

  const list = useQuery({
    queryKey: ["admin", "audit", page, action, target],
    placeholderData: keepPreviousData,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), size: String(SIZE) });
      if (action) params.set("action", action);
      if (target) params.set("target", target);
      return api<Page<AdminAuditLog>>(`/api/admin/audit-logs?${params}`);
    },
  });

  const data = list.data;
  return (
    <section className={`${card} space-y-3`}>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <select value={action} onChange={(e) => { setAction(e.target.value as "" | AdminAction); setPage(0); }} aria-label="Lọc hành động" className={`${input} sm:w-64`}>
          <option value="">Mọi hành động</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{adminActionLabel[a]}</option>)}
        </select>
        <input value={targetInput} onChange={(e) => setTargetInput(e.target.value)} placeholder="Đối tượng: mã sản phẩm hoặc id user" aria-label="Lọc theo đối tượng" className={input} />
      </div>
      {list.isPending && <TableSkeleton rows={5} />}
      {list.isError && <p role="alert" className="text-danger">Không tải được nhật ký quản trị.</p>}
      {data?.items.length === 0 && <p className="text-sm text-muted">Không có bản ghi nào khớp bộ lọc.</p>}
      {!!data?.items.length && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead><tr>{["Thời gian", "Admin", "Hành động", "Đối tượng", "Giá trị cũ", "Giá trị mới"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{data.items.map((l) => (
              <tr key={l.id}>
                <td className={`${td} whitespace-nowrap text-muted`}>{formatDateTime(l.createdAt)}</td>
                <td className={td}>#{l.adminUserId}</td>
                <td className={td}>{adminActionLabel[l.action] ?? l.action}</td>
                <td className={td}>{l.targetType}<span className="text-muted"> · {l.targetKey}</span></td>
                <td className={`${td} max-w-[14rem] truncate text-muted`} title={l.oldValue ?? ""}>{l.oldValue ?? "—"}</td>
                <td className={`${td} max-w-[14rem] truncate`} title={l.newValue ?? ""}>{l.newValue ?? "—"}</td>
              </tr>))}</tbody>
          </table>
        </div>)}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={!data?.hasPrevious} onClick={() => setPage((p) => Math.max(0, p - 1))} className={`${btnLight} disabled:opacity-50`}>Trang trước</button>
        <span className="text-sm text-muted">Trang {data ? data.page + 1 : page + 1}{data && data.totalPages > 0 ? `/${data.totalPages}` : ""}{data ? ` · ${data.totalItems} bản ghi` : ""}</span>
        <button disabled={!data?.hasNext} onClick={() => setPage((p) => p + 1)} className={`${btnLight} disabled:opacity-50`}>Trang sau</button>
      </div>
    </section>
  );
}
