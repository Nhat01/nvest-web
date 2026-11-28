// Client duy nhất nói chuyện với backend: gắn token, đọc lỗi RFC 7807 (R66), sinh Idempotency-Key (R65),
// và tự làm mới access token bằng refresh token (R72-R74).
import type { TokenResponse } from "./types";

export class ApiError extends Error {
  constructor(
    public status: number, public title: string, message: string,
    public fields?: Record<string, string>,
    /** Mã máy đọc được của backend, ví dụ EMAIL_NOT_VERIFIED (R76). */
    public code?: string,
    /** Giây cần chờ khi bị giới hạn (429, header Retry-After). */
    public retryAfter?: number,
  ) {
    super(message);
  }
}

const ACCESS = "nvest.token";
const REFRESH = "nvest.refresh";
export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(ACCESS)),
  set: (t: string) => localStorage.setItem(ACCESS, t),
  getRefresh: () => (typeof window === "undefined" ? null : localStorage.getItem(REFRESH)),
  setPair: (access: string, refresh: string) => { localStorage.setItem(ACCESS, access); localStorage.setItem(REFRESH, refresh); },
  clear: () => { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); },
};

/** Tạo một lần cho mỗi "ý định" của người dùng (useRef trong form) và dùng lại khi bấm gửi lại. */
export const newIdempotencyKey = () => crypto.randomUUID();

interface Options { method?: string; body?: unknown; idempotencyKey?: string }

/** /api/auth/* công khai. KHÔNG gửi Bearer ở đây: token cũ/hết hạn trên endpoint công khai vẫn bị Spring trả 401. */
const isAuthPath = (path: string) => path.startsWith("/api/auth/");

type RefreshOutcome = "ok" | "rejected" | "error";

const withLock = <T,>(fn: () => Promise<T>): Promise<T> =>
  typeof navigator !== "undefined" && "locks" in navigator ? (navigator.locks.request("nvest-refresh", fn) as Promise<T>) : fn();

async function doRefresh(usedToken: string): Promise<RefreshOutcome> {
  // Tab khác (hoặc request trước) đã làm mới trong lúc ta chờ khóa: dùng token mới, KHÔNG xoay lần nữa.
  // Dùng lại refresh token đã xoay bị backend coi là bị lộ và thu hồi cả phiên (R73).
  const current = tokenStore.get();
  if (current && current !== usedToken) return "ok";
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return "rejected";
  let res: Response;
  try {
    res = await fetch("/api/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
  } catch {
    return "error";            // mất mạng: giữ nguyên phiên, thử lại sau
  }
  if (res.ok) {
    const t = (await res.json()) as TokenResponse;
    tokenStore.setPair(t.accessToken, t.refreshToken);
    return "ok";
  }
  return res.status === 401 || res.status === 400 ? "rejected" : "error";
}

let inflight: Promise<RefreshOutcome> | null = null;
/** Single-flight: mọi request cùng gặp 401 dùng chung MỘT lần refresh (trong tab) và một khóa (giữa các tab). */
export function refreshTokens(usedToken: string): Promise<RefreshOutcome> {
  const current = tokenStore.get();
  if (current && current !== usedToken) return Promise.resolve("ok");   // 401 đến muộn, token đã được làm mới
  inflight ??= withLock(() => doRefresh(usedToken)).finally(() => { inflight = null; });
  return inflight;
}

function endSession() {
  tokenStore.clear();
  window.dispatchEvent(new Event("nvest:unauthorized"));
}

async function request<T>(path: string, opts: Options, retried: boolean): Promise<T> {
  const { method = "GET", body, idempotencyKey } = opts;
  const headers: Record<string, string> = {};
  const token = isAuthPath(path) ? null : tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;

  if (res.status === 401 && token) {          // access token hết hạn: thử làm mới đúng một lần rồi gửi lại
    if (!retried) {
      const outcome = await refreshTokens(token);
      if (outcome === "ok") return request<T>(path, opts, true);   // giữ nguyên Idempotency-Key
      if (outcome === "rejected") endSession();
    } else endSession();
  }
  const problem = await res.json().catch(() => ({}));
  const retryAfter = Number(res.headers.get("Retry-After"));
  throw new ApiError(res.status, problem.title ?? "Error", problem.detail ?? "Có lỗi xảy ra, thử lại sau", problem.errors,
    problem.code, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
}

export const api = <T,>(path: string, opts: Options = {}): Promise<T> => request<T>(path, opts, false);

export interface DownloadResult {
  blob: Blob;
  filename: string;
  /** Backend cắt bớt khi vượt 10.000 dòng. */
  truncated: boolean;
  rows: number | null;
}

/** Tải file (CSV) có xác thực, dùng chung cơ chế refresh token với `api`. */
async function requestDownload(path: string, retried: boolean): Promise<DownloadResult> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { headers });
  if (res.status === 401 && token) {
    if (!retried) {
      const outcome = await refreshTokens(token);
      if (outcome === "ok") return requestDownload(path, true);
      if (outcome === "rejected") endSession();
    } else endSession();
  }
  if (!res.ok) {
    const problem = await res.json().catch(() => ({}));
    const retryAfter = Number(res.headers.get("Retry-After"));
    throw new ApiError(res.status, problem.title ?? "Error", problem.detail ?? "Có lỗi xảy ra, thử lại sau",
      problem.errors, problem.code, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined);
  }

  const disposition = res.headers.get("Content-Disposition") ?? "";
  const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? "download.csv";
  const rowsHeader = res.headers.get("X-Export-Rows");
  const rows = rowsHeader && Number.isFinite(Number(rowsHeader)) ? Number(rowsHeader) : null;
  return {
    blob: await res.blob(),
    filename,
    truncated: res.headers.get("X-Export-Truncated") === "true",
    rows,
  };
}

export const download = (path: string): Promise<DownloadResult> => requestDownload(path, false);
