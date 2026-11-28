import type { AccountStatus, MaturityOption, PaymentStatus } from "./types";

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
export const notificationLabel: Record<string, string> = { DepositSucceeded: "Nạp tiền", WithdrawalSettled: "Rút tiền", SavingsMatured: "Đáo hạn gói" };
