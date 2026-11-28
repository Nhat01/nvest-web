"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { countUnread, getSeen } from "@/lib/notifications";
import type { AppNotification } from "@/lib/types";

export function NotificationBell({ userId }: { userId: number }) {
  // Thông báo đến sau thao tác vài giây (relay Kafka chạy theo chu kỳ), nên tải lại định kỳ.
  const { data } = useQuery({ queryKey: ["notifications", "bell"], refetchInterval: 15_000,
    queryFn: () => api<AppNotification[]>("/api/notifications?size=20") });
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setSeen(getSeen(userId));
    read();
    window.addEventListener("nvest:notif-seen", read);
    return () => window.removeEventListener("nvest:notif-seen", read);
  }, [userId]);
  const unread = data ? countUnread(data, seen) : 0;

  return (
    <Link href="/notifications" aria-label={unread ? `Thông báo, ${unread} thông báo mới` : "Thông báo"} className="relative grid size-9 place-items-center rounded-full hover:bg-wash">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6zM10 19a2 2 0 004 0" /></svg>
      {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[11px] font-semibold leading-[18px] text-white">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
