"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Busy, btnLight } from "./ui";

const COOLDOWN = 60;   // khớp NVEST_EMAIL_TOKEN_COOLDOWN của backend (R77)

/**
 * Nút gửi lại email xác thực. Backend luôn trả 204 (không lộ email có tồn tại hay không) và im lặng bỏ qua
 * khi còn trong cooldown, nên giao diện tự đếm ngược 60 giây thay vì tin vào phản hồi.
 */
export function ResendVerification({ email, initialWait = 0 }: { email: string; initialWait?: number }) {
  const [wait, setWait] = useState(initialWait);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function resend() {
    setBusy(true); setError("");
    try {
      await api("/api/auth/resend-verification", { method: "POST", body: { email } });
      setSent(true); setWait(COOLDOWN);
    } catch {
      setError("Không gửi lại được. Kiểm tra kết nối rồi thử lại.");
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={resend} disabled={busy || wait > 0} className={`${btnLight} w-full disabled:opacity-60`}>
        <Busy on={busy}>{wait > 0 ? `Gửi lại email sau ${wait} giây` : "Gửi lại email xác thực"}</Busy>
      </button>
      {sent && <p role="status" className="text-xs text-muted">Nếu email đúng và chưa được xác thực, link mới đã được gửi. Link cũ không còn dùng được.</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
