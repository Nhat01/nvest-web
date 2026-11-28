"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, tokenStore } from "./api";
import type { TokenResponse, UserProfile } from "./types";

interface AuthState {
  user: UserProfile | null; ready: boolean;
  login(email: string, password: string): Promise<void>;
  /** allDevices: thu hồi mọi refresh token của user, không chỉ phiên hiện tại. */
  logout(allDevices?: boolean): void;
}
const Ctx = createContext<AuthState>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  /** Xóa phiên phía trình duyệt (dùng khi phiên đã hết hạn hoặc bị thu hồi từ server). */
  const clearSession = useCallback(() => { tokenStore.clear(); setUser(null); qc.clear(); }, [qc]);

  /** Người dùng chủ động đăng xuất: thu hồi refresh token ở server (R74), không chờ kết quả, rồi xóa phiên. */
  const logout = useCallback((allDevices = false) => {
    const refreshToken = tokenStore.getRefresh();
    if (refreshToken) api("/api/auth/logout", { method: "POST", body: { refreshToken, allDevices } }).catch(() => {});
    clearSession();
  }, [clearSession]);

  useEffect(() => {
    (tokenStore.get() ? api<UserProfile>("/api/me").then(setUser).catch(() => {}) : Promise.resolve())
      .finally(() => setReady(true));
    window.addEventListener("nvest:unauthorized", clearSession);
    return () => window.removeEventListener("nvest:unauthorized", clearSession);
  }, [clearSession]);

  const login = async (email: string, password: string) => {
    const t = await api<TokenResponse>("/api/auth/login", { method: "POST", body: { email, password } });
    tokenStore.setPair(t.accessToken, t.refreshToken);
    setUser(await api<UserProfile>("/api/me"));
  };
  return <Ctx.Provider value={{ user, ready, login, logout }}>{children}</Ctx.Provider>;
}
