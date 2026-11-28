const vnd = new Intl.NumberFormat("vi-VN");
export const formatVnd = (n: number) => `${vnd.format(n)} ₫`;
/** Ngày chỉ có yyyy-MM-dd được hiểu theo lịch địa phương, không lệch ngày khi đổi múi giờ. */
export const formatDate = (iso: string) =>
  (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso)).toLocaleDateString("vi-VN");
export const daysBetween = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 86_400_000);

/** Ngày hôm nay theo giờ Việt Nam (R39), dạng yyyy-MM-dd, khớp với "ngày" nghiệp vụ của backend. */
export const todayVn = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

/** Lãi ước tính, làm tròn xuống như R2, R8. Dùng số nguyên (điểm cơ bản) để không sai số dấu phẩy động. */
export const estimateInterest = (principal: number, ratePercent: number, days: number) =>
  Math.floor((principal * Math.round(ratePercent * 100) * days) / (10_000 * 365));

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
};
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
