// Khớp với các record response của backend (số tiền: VND nguyên; lãi suất: phần trăm/năm, R67)
export type AccountStatus = "ACTIVE" | "MATURED" | "CLOSED" | "RENEWED" | "CLOSED_EARLY";
export type MaturityOption = "PAYOUT_ALL" | "RENEW_PRINCIPAL" | "RENEW_ALL";
export type PaymentStatus = "PENDING" | "SUCCEEDED" | "FAILED" | "UNKNOWN";

export interface UserProfile { id: number; email: string; fullName: string; role: "USER" | "ADMIN"; emailVerified: boolean }
export interface TokenResponse { accessToken: string; tokenType: string; expiresIn: number; refreshToken: string; refreshExpiresIn: number }
export interface Balance { available: number; held: number }
export interface Product { code: string; name: string; termDays: number; annualRatePercent: number; minAmount: number; maxAmount: number }
export interface SavingsAccount {
  id: number; productId: number; productCode: string; productName: string; cycleNo: number; parentId: number | null; principal: number;
  annualRatePercent: number; termDays: number; startDate: string; maturityDate: string;
  status: AccountStatus; maturityOption: MaturityOption; accruedInterest: number | null;
}
export interface Payment { id: number; orderCode: string; direction: "DEPOSIT" | "WITHDRAW"; amount: number; status: PaymentStatus; checkoutUrl: string | null; createdAt: string }
export interface StatementLine { entryId: number; txType: string; balanceType: "AVAILABLE" | "HELD"; amount: number; description: string; createdAt: string }
export interface Settlement { id: number; type: "MATURITY" | "EARLY_WITHDRAWAL"; optionApplied: MaturityOption; principal: number; interest: number; newAccountId: number | null; fallbackReason: string | null }
export interface SavingsSummary { activeCount: number; totalPrincipal: number; accruedInterest: number; expectedInterest: number }
export interface AdminProduct extends Product { status: "ON_SALE" | "STOPPED" }
export interface AppNotification { id: number; type: string; message: string; createdAt: string }
