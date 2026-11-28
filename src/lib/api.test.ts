import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, tokenStore } from "./api";

const json = (status: number, body: unknown, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers });
const respond = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(status, body)));
const pair = (access: string, refresh: string) => ({ accessToken: access, tokenType: "Bearer", expiresIn: 3600, refreshToken: refresh, refreshExpiresIn: 100 });
const bearer = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("api client", () => {
  it("gắn Bearer token và Idempotency-Key", async () => {
    tokenStore.set("abc");
    respond(200, { ok: true });
    await api("/api/x", { method: "POST", body: { a: 1 }, idempotencyKey: "k1" });
    const init = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(init.headers.Authorization).toBe("Bearer abc");
    expect(init.headers["Idempotency-Key"]).toBe("k1");
  });

  it("đọc lỗi problem+json, giữ lỗi từng trường và code", async () => {
    respond(403, { title: "Email not verified", detail: "x", code: "EMAIL_NOT_VERIFIED", errors: { email: "không hợp lệ" } });
    const err = (await api("/api/x").catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(403);
    expect(err.code).toBe("EMAIL_NOT_VERIFIED");
    expect(err.fields).toEqual({ email: "không hợp lệ" });
  });

  it("429: đọc Retry-After", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(429, { title: "Too many" }, { "Retry-After": "42" })));
    const err = (await api("/api/auth/login", { method: "POST", body: {} }).catch((e) => e)) as ApiError;
    expect(err.status).toBe(429);
    expect(err.retryAfter).toBe(42);
  });

  it("endpoint /api/auth/* không gửi Bearer dù đang có token cũ", async () => {
    tokenStore.setPair("stale", "r1");
    respond(200, pair("a", "b"));
    await api("/api/auth/login", { method: "POST", body: {} });
    const init = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][1];
    expect(init.headers.Authorization).toBeUndefined();
  });
});

describe("hết hạn phiên", () => {
  it("401 khi đang có token nhưng không có refresh token: xóa token và phát sự kiện đăng xuất", async () => {
    tokenStore.set("expired");
    const onLogout = vi.fn();
    window.addEventListener("nvest:unauthorized", onLogout);
    respond(401, { title: "Authentication failed" });
    await api("/api/x").catch(() => {});
    expect(tokenStore.get()).toBeNull();
    expect(onLogout).toHaveBeenCalledOnce();
    window.removeEventListener("nvest:unauthorized", onLogout);
  });

  it("401 khi chưa có token (đăng nhập sai) không phát sự kiện đăng xuất", async () => {
    const onLogout = vi.fn();
    window.addEventListener("nvest:unauthorized", onLogout);
    respond(401, { title: "Authentication failed" });
    await api("/api/auth/login", { method: "POST", body: {} }).catch(() => {});
    expect(onLogout).not.toHaveBeenCalled();
    window.removeEventListener("nvest:unauthorized", onLogout);
  });

  it("401 rồi refresh thành công: lưu cặp token mới, gửi lại đúng một lần với cùng Idempotency-Key", async () => {
    tokenStore.setPair("old", "r1");
    const seen: { url: string; auth?: string; key?: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      seen.push({ url, auth: bearer(init), key: (init.headers as Record<string, string>)["Idempotency-Key"] });
      if (url === "/api/auth/refresh") return json(200, pair("new", "r2"));
      return bearer(init) === "Bearer new" ? json(200, { ok: true }) : json(401, { title: "expired" });
    }));
    await expect(api("/api/pay", { method: "POST", body: {}, idempotencyKey: "k9" })).resolves.toEqual({ ok: true });
    expect(tokenStore.get()).toBe("new");
    expect(tokenStore.getRefresh()).toBe("r2");
    expect(seen.map((s) => s.url)).toEqual(["/api/pay", "/api/auth/refresh", "/api/pay"]);
    expect(seen[2].key).toBe("k9");
  });

  it("nhiều request cùng 401: chỉ MỘT lần refresh (single-flight)", async () => {
    tokenStore.setPair("old", "r1");
    let refreshCalls = 0;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      if (url === "/api/auth/refresh") { refreshCalls++; return json(200, pair("new", "r2")); }
      return bearer(init) === "Bearer new" ? json(200, { ok: true }) : json(401, { title: "expired" });
    }));
    await Promise.all([api("/api/a"), api("/api/b"), api("/api/c")]);
    expect(refreshCalls).toBe(1);
  });

  it("refresh bị từ chối (401): xóa phiên và phát sự kiện đăng xuất", async () => {
    tokenStore.setPair("old", "revoked");
    const onLogout = vi.fn();
    window.addEventListener("nvest:unauthorized", onLogout);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => json(401, { title: url })));
    await api("/api/x").catch(() => {});
    expect(tokenStore.get()).toBeNull();
    expect(tokenStore.getRefresh()).toBeNull();
    expect(onLogout).toHaveBeenCalledOnce();
    window.removeEventListener("nvest:unauthorized", onLogout);
  });

  it("refresh lỗi tạm thời (500): giữ nguyên phiên, không đăng xuất", async () => {
    tokenStore.setPair("old", "r1");
    const onLogout = vi.fn();
    window.addEventListener("nvest:unauthorized", onLogout);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (url === "/api/auth/refresh" ? json(500, {}) : json(401, { title: "expired" }))));
    await api("/api/x").catch(() => {});
    expect(tokenStore.get()).toBe("old");
    expect(tokenStore.getRefresh()).toBe("r1");
    expect(onLogout).not.toHaveBeenCalled();
    window.removeEventListener("nvest:unauthorized", onLogout);
  });
});
