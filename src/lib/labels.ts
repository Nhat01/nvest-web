import type { AccountStatus, AdminAction, DashboardAlert, MaturityOption, PaymentStatus, UserStatus } from "./types";

export const optionLabel: Record<MaturityOption, string> = {
  PAYOUT_ALL: "Nhận cả gốc và lãi về ví",
  RENEW_PRINCIPAL: "Tái gửi gốc, lãi về ví",
  RENEW_ALL: "Tái gửi cả gốc và lãi",
};
export const statusLabel: Record<AccountStatus, string> = {
  ACTIVE: "Đang chạy", MATURED: "Đã đáo hạn", CLOSED: "Đã tất toán", RENEWED: "Đã tái gửi", CLOSED_EARLY: "Đã rút trước hạn",
};
export const fallbackLabel: Record<string, string> = {
  PRODUCT_NOT_ON_SALE: "Sản phẩm đã ngừng bán nên khoản tiền được trả về ví",
  AMOUNT_OUT_OF_RANGE: "Số tiền tái gửi vượt hạn mức nên khoản tiền được trả về ví",
};
export const shortOption: Record<MaturityOption, string> = { PAYOUT_ALL: "Nhận về ví", RENEW_PRINCIPAL: "Tái gửi gốc", RENEW_ALL: "Tái gửi cả gốc và lãi" };
export const paymentStatusLabel: Record<PaymentStatus, string> = { PENDING: "Đang chờ", SUCCEEDED: "Thành công", FAILED: "Thất bại", UNKNOWN: "Đang xử lý" };
export const txLabel: Record<string, string> = {
  DEPOSIT: "Nạp tiền", WITHDRAW_HOLD: "Giữ tiền để rút", WITHDRAW_RELEASE: "Hoàn tiền giữ", WITHDRAW_CONFIRM: "Rút tiền",
  OPEN_SAVINGS: "Mở gói tiết kiệm", MATURITY_SETTLEMENT: "Đáo hạn", EARLY_WITHDRAWAL: "Rút trước hạn",
};
export const notificationLabel: Record<string, string> = {
  DepositSucceeded: "Nạp tiền", WithdrawalSettled: "Rút tiền",
  SavingsMatured: "Đáo hạn gói", SavingsMaturityReminder: "Sắp đáo hạn",
};
export const userStatusLabel: Record<UserStatus, string> = { ACTIVE: "Đang hoạt động", LOCKED: "Đã khóa" };
export const balanceTypeLabel: Record<"AVAILABLE" | "HELD", string> = { AVAILABLE: "Khả dụng", HELD: "Đang giữ" };
export const directionLabel: Record<"IN" | "OUT", string> = { IN: "Tiền vào", OUT: "Tiền ra" };
export const adminActionLabel: Record<AdminAction, string> = {
  PRODUCT_CREATED: "Tạo sản phẩm", PRODUCT_RATE_CHANGED: "Đổi lãi suất", PRODUCT_STOPPED: "Ngừng bán",
  USER_LOCKED: "Khóa người dùng", USER_UNLOCKED: "Mở khóa người dùng",
};
export const dashboardAlertLabel: Record<DashboardAlert, string> = {
  LEDGER_INCONSISTENT: "Sổ cái không khớp",
  CUSTODY_MISMATCH: "Ví custody lệch tổng gốc",
  MATURITY_OVERDUE: "Có gói quá hạn chưa quyết toán",
  OUTBOX_BACKLOG: "Sự kiện outbox tồn đọng",
  WITHDRAWAL_STUCK: "Lệnh rút bị kẹt",
};
