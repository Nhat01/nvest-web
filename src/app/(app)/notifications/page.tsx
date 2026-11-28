"use client";
import { useEffect, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { notificationLabel } from "@/lib/labels";
import { getSeen, isUnread, markSeen } from "@/lib/notifications";
import { Chip, TableSkeleton, btnLight, card } from "@/components/ui";
import type { AppNotification } from "@/lib/types";

const STEP = 20;
export default function NotificationsPage() {
  const { user } = useAuth();
  const [size, setSize] = useState(STEP);
  const seenOnArrival = useRef<string | null>(user ? getSeen(user.id) : null);   // giữ mốc cũ để còn đánh dấu "Mới"
  const { data, isPending, isError } = useQuery({ queryKey: ["notifications", size], refetchInterval: 15_000, placeholderData: keepPreviousData,
    queryFn: () => api<AppNotification[]>(`/api/notifications?size=${size}`) });
  useEffect(() => { if (user && data) markSeen(user.id, data); }, [user, data]);

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Thông báo</h1>
      {isPending && <TableSkeleton rows={3} />}
      {isError && <p role="alert" className="text-danger">Không tải được thông báo. Tải lại trang để thử lại.</p>}
      {data?.length === 0 && (
        <div className={`${card} py-10 text-center`}><b>Chưa có thông báo nào</b>
          <p className="mt-1 text-sm text-muted">Khi bạn nạp tiền, rút tiền hoặc gói tiết kiệm đáo hạn, thông báo sẽ hiện ở đây.</p></div>)}
      <ul className="space-y-2.5">
        {data?.map((n) => (
          <li key={n.id} className={`${card} !p-4 ${isUnread(n, seenOnArrival.current) ? "border-grow" : ""}`}>
            <div className="mb-1 flex items-center justify-between text-xs text-muted">
              <span className="flex items-center gap-2"><Chip>{notificationLabel[n.type] ?? "Thông báo"}</Chip>{isUnread(n, seenOnArrival.current) && <Chip tone="ok">Mới</Chip>}</span>
              <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
            </div>
            <p className="text-sm leading-relaxed">{n.message}</p>
          </li>))}
      </ul>
      {data && data.length >= size && <button onClick={() => setSize(size + STEP)} className={btnLight}>Xem thêm</button>}
    </div>
  );
}
