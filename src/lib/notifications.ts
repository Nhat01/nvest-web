import type { AppNotification } from "./types";

// Backend chưa có trạng thái "đã đọc", nên tạm lưu thời điểm xem gần nhất trong trình duyệt (theo từng user).
const key = (userId: number) => `nvest.notif.seen.${userId}`;
export const getSeen = (userId: number): string | null => (typeof window === "undefined" ? null : localStorage.getItem(key(userId)));
export function markSeen(userId: number, items: AppNotification[]) {
  if (!items.length) return;
  const newest = items.reduce((a, b) => (Date.parse(b.createdAt) > Date.parse(a.createdAt) ? b : a)).createdAt;
  localStorage.setItem(key(userId), newest);
  window.dispatchEvent(new Event("nvest:notif-seen"));
}
export const isUnread = (n: AppNotification, seen: string | null) => !seen || Date.parse(n.createdAt) > Date.parse(seen);
export const countUnread = (items: AppNotification[], seen: string | null) => items.filter((n) => isUnread(n, seen)).length;
