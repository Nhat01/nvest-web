"use client";
import { useState } from "react";
import { Eye, EyeOff, Lock, Check, X } from "lucide-react";
import { input } from "@/components/ui";
import { cn } from "@/lib/utils";

const byteLength = (s: string) => new TextEncoder().encode(s).length;

export function getPasswordScore(password: string) {
  const checks = {
    length: password.length >= 8 && byteLength(password) <= 72,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score, byteOk: byteLength(password) <= 72 };
}

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  isValid?: boolean;
}

export function PasswordInput({
  className,
  hasError,
  isValid,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={cn(
          input,
          "pl-10 pr-10 py-3 transition-colors",
          hasError && "border-red-300 bg-red-50/30 focus:border-red-400 focus:ring-red-200",
          isValid && !hasError && "border-emerald-300 focus:border-emerald-400 focus:ring-emerald-200",
          className
        )}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const { checks, score, byteOk } = getPasswordScore(password);

  const levels = [
    { label: "Quá yếu", color: "bg-red-500", text: "text-red-600" },
    { label: "Yếu", color: "bg-orange-500", text: "text-orange-600" },
    { label: "Trung bình", color: "bg-amber-500", text: "text-amber-600" },
    { label: "Mạnh", color: "bg-emerald-500", text: "text-emerald-600" },
    { label: "Rất mạnh", color: "bg-emerald-600", text: "text-emerald-700" },
  ];

  const current = levels[score] ?? levels[0];

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-1 gap-1.5">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-all duration-300",
                score >= step ? current.color : "bg-slate-100"
              )}
            />
          ))}
        </div>
        <span className={cn("text-[11px] font-bold uppercase tracking-wider", current.text)}>
          {current.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-medium">
        <RuleItem ok={checks.length} label="8–72 ký tự" />
        <RuleItem ok={checks.upper} label="Có chữ in hoa (A-Z)" />
        <RuleItem ok={checks.number} label="Có chữ số (0-9)" />
        <RuleItem ok={checks.special} label="Có ký tự đặc biệt" />
      </div>

      {!byteOk && (
        <p className="text-[11px] font-semibold text-red-500">
          Mật khẩu vượt quá giới hạn 72 byte UTF-8.
        </p>
      )}
    </div>
  );
}

function RuleItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className={cn("flex items-center gap-1.5 transition-colors", ok ? "text-emerald-600" : "text-slate-400")}>
      {ok ? <Check className="size-3 shrink-0" /> : <X className="size-3 shrink-0" />}
      <span>{label}</span>
    </div>
  );
}
