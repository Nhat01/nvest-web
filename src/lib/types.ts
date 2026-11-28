// Khớp với các record response của backend (số tiền: VND nguyên; lãi suất: phần trăm/năm, R67)
export type AccountStatus = "ACTIVE" | "MATURED" | "CLOSED" | "RENEWED" | "CLOSED_EARLY";
export type MaturityOption = "PAYOUT_ALL" | "RENEW_PRINCIPAL" | "RENEW_ALL";
export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "UNKNOWN";
export type PaymentDirection = "DEPOSIT" | "WITHDRAW";
export type SettlementType = "MATURITY" | "EARLY_WITHDRAWAL";
export type ProductStatus = "ON_SALE" | "STOPPED";
export type UserStatus = "ACTIVE" | "LOCKED";
export type LedgerTxType =
  | "DEPOSIT" | "WITHDRAW_HOLD" | "WITHDRAW_RELEASE" | "WITHDRAW_CONFIRM"
  | "OPEN_SAVINGS" | "MATURITY_SETTLEMENT" | "EARLY_WITHDRAWAL";
export type BalanceType = "AVAILABLE" | "HELD";
export type TransactionDirection = "IN" | "OUT";
export type AdminAction =
  | "PRODUCT_CREATED" | "PRODUCT_RATE_CHANGED" | "PRODUCT_STOPPED" | "USER_LOCKED" | "USER_UNLOCKED";
export type DashboardAlert =
  | "LEDGER_INCONSISTENT" | "CUSTODY_MISMATCH" | "MATURITY_OVERDUE" | "OUTBOX_BACKLOG" | "WITHDRAWAL_STUCK";

/** Mọi danh sách phân trang của backend (TransactionHistoryPage, AdminUserPage, AdminAuditLogPage) cùng hình dạng. */
export interface Page<T> {
  items: T[]; page: number; size: number; totalItems: number; totalPages: number;
  hasNext: boolean; hasPrevious: boolean;
}

export interface UserProfile { id: number; email: string; fullName: string; role: "USER" | "ADMIN"; emailVerified: boolean }
export interface TokenResponse { accessToken: string; tokenType: string; expiresIn: number; refreshToken: string; refreshExpiresIn: number }
export interface Balance { available: number; held: number }
export interface Product { code: string; name: string; termDays: number; annualRatePercent: number; minAmount: number; maxAmount: number }
export interface SavingsAccount {
  id: number; productId: number; productCode: string; productName: string; cycleNo: number; parentId: number | null; principal: number;
  annualRatePercent: number; termDays: number; startDate: string; maturityDate: string;
  status: AccountStatus; maturityOption: MaturityOption; accruedInterest: number | null;
}
export interface Payment { id: number; orderCode: string; direction: PaymentDirection; amount: number; status: PaymentStatus; checkoutUrl: string | null; createdAt: string }
export interface StatementLine {
  entryId: number; txType: LedgerTxType; balanceType: BalanceType; amount: number;
  referenceType: string | null; referenceId: number | null; description: string; createdAt: string;
}
export interface Settlement { id: number; type: SettlementType; optionApplied: MaturityOption; principal: number; interest: number; newAccountId: number | null; fallbackReason: string | null }
export interface SavingsSummary { activeCount: number; totalPrincipal: number; accruedInterest: number; expectedInterest: number }
/** Kết quả mô phỏng lãi / rút trước hạn; các trường earlyWithdrawal* là null khi đã chạm ngày đáo hạn. */
export interface SavingsSimulation {
  productCode: string; productName: string; principal: number;
  annualRatePercent: number; demandRatePercent: number;
  termDays: number; startDate: string; maturityDate: string; asOfDate: string;
  daysHeld: number; daysRemaining: number;
  maturityInterest: number; maturityPayout: number;
  earlyWithdrawalAvailable: boolean;
  earlyWithdrawalInterest: number | null; earlyWithdrawalPayout: number | null; interestLoss: number | null;
}
export interface AdminProduct extends Product { status: ProductStatus }
export interface AppNotification { id: number; type: string; message: string; createdAt: string }

export interface AdminUser {
  id: number; email: string; fullName: string; role: "USER" | "ADMIN";
  status: UserStatus; emailVerified: boolean; createdAt: string;
}
export interface AdminAuditLog {
  id: number; adminUserId: number; action: AdminAction; targetType: string; targetKey: string;
  oldValue: string | null; newValue: string | null; createdAt: string;
}
export interface AdminDashboard {
  generatedAt: string; businessDate: string;
  users: { total: number; verified: number; unverified: number; locked: number; admins: number; registeredLast7Days: number };
  savings: {
    activeCount: number; activePrincipal: number; expectedInterest: number;
    byProduct: { code: string; name: string; activeCount: number; principal: number }[];
    maturingSoon: { days: number; count: number; principal: number; expectedInterest: number };
    overdueCount: number; overduePrincipal: number;
  };
  wallets: { externalBalance: number; custodyBalance: number; interestPoolBalance: number; interestDisbursed: number; userAvailable: number; userHeld: number };
  openPayments: { direction: PaymentDirection; status: PaymentStatus; count: number; amount: number; oldestCreatedAt: string; oldestAgeSeconds: number }[];
  health: {
    kafkaEnabled: boolean; outboxPending: number; outboxOldestAgeSeconds: number | null;
    ledger: { ledgerTotal: number; walletTotal: number; mismatchedWallets: number; consistent: boolean };
    custodyMatchesActivePrincipal: boolean;
  };
  alerts: DashboardAlert[];
}
