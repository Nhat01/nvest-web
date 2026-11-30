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
import { Bell, BellOff, Info, CheckCircle2, AlertTriangle, TrendingUp, Landmark, ArrowDownLeft, ArrowUpRight, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const STEP = 20;

export default function NotificationsPage() {
  const { user } = useAuth();
  const [size, setSize] = useState(STEP);
  const seenOnArrival = useRef<string | null>(user ? getSeen(user.id) : null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["notifications", size],
    refetchInterval: 15_000,
    placeholderData: keepPreviousData,
    queryFn: () => api<AppNotification[]>(`/api/notifications?size=${size}`)
  });

  useEffect(() => {
    if (user && data) markSeen(user.id, data);
  }, [user, data]);

  const getIcon = (type: string) => {
    if (type.includes("DEPOSIT")) return <ArrowDownLeft className="size-4 text-emerald-600" />;
    if (type.includes("WITHDRAW")) return <ArrowUpRight className="size-4 text-blue-600" />;
    if (type.includes("SAVINGS") || type.includes("MATURITY")) return <PiggyBankIcon className="size-4 text-primary" />;
    if (type.includes("INTEREST")) return <TrendingUp className="size-4 text-emerald-600" />;
    return <Info className="size-4 text-slate-400" />;
  };

  const PiggyBankIcon = ({ className }: { className?: string }) => (
    <Landmark className={className} />
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Trung tâm thông báo</h1>
          <p className="text-sm text-slate-500 font-medium">Cập nhật những biến động mới nhất từ tài khoản của bạn</p>
        </div>
        <div className="rounded-full bg-slate-100 p-2 text-slate-400">
          <Bell className="size-5" />
        </div>
      </div>

      {isPending && <TableSkeleton rows={4} />}

      {isError && (
        <div className="rounded-2xl bg-red-50 border border-red-100 p-6 text-center">
          <AlertTriangle className="size-8 text-red-500 mx-auto mb-3" />
          <p className="text-sm text-red-700 font-medium">Không thể tải thông báo. Vui lòng thử lại sau.</p>
        </div>
      )}

      {data?.length === 0 && (
        <div className={`${card} py-16 text-center`}>
          <div className="mx-auto size-16 rounded-full bg-slate-50 grid place-items-center mb-4 text-slate-300">
            <BellOff className="size-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">Hộp thư trống</h3>
          <p className="text-sm text-slate-500 max-w-xs mx-auto font-medium">
            Mọi biến động về số dư, trạng thái tiết kiệm sẽ được thông báo trực tiếp tại đây.
          </p>
        </div>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {data?.map((n, idx) => {
            const unread = isUnread(n, seenOnArrival.current);
            return (
              <motion.li
                key={n.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={cn(
                  card,
                  "!p-4 flex gap-4 items-start transition-all",
                  unread ? "border-primary bg-blue-50/20 shadow-sm" : "hover:border-slate-300"
                )}
              >
                <div className={cn(
                  "mt-1 size-10 shrink-0 rounded-xl grid place-items-center bg-slate-100",
                  unread && "bg-primary/10 shadow-sm shadow-primary/5"
                )}>
                  {getIcon(n.type)}
                </div>

                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Chip tone="primary" className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 border-none text-slate-600">
                        {notificationLabel[n.type] ?? "Hệ thống"}
                      </Chip>
                      {unread && (
                        <span className="flex h-2 w-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <time className="text-[11px] font-bold text-slate-400 uppercase tracking-tight flex items-center gap-1">
                      <Clock className="size-3" /> {formatDateTime(n.createdAt)}
                    </time>
                  </div>
                  <p className={cn(
                    "text-sm leading-relaxed",
                    unread ? "font-bold text-slate-900" : "text-slate-600 font-medium"
                  )}>
                    {n.message}
                  </p>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {data && data.length >= size && (
        <div className="pt-4 flex justify-center">
          <button
            onClick={() => setSize(size + STEP)}
            className={cn(btnLight, "px-8 py-2.5 font-bold shadow-sm")}
          >
            Tải thêm thông báo cũ hơn
          </button>
        </div>
      )}
    </div>
  );
}

