"use client";
import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatVnd } from "@/lib/format";
import { card } from "./ui";
import { TrendingUp, Info } from "lucide-react";

interface AssetChartProps {
  totalPrincipal: number;
  expectedInterest: number;
}

export function AssetChart({ totalPrincipal, expectedInterest }: AssetChartProps) {
  // Generate realistic projected growth data for the next 6 months based on current holdings
  const base = totalPrincipal || 10_000_000;
  const monthlyRate = expectedInterest > 0 && totalPrincipal > 0
    ? (expectedInterest / totalPrincipal) / 6
    : 0.005;

  const data = Array.from({ length: 7 }, (_, i) => {
    const month = new Date();
    month.setMonth(month.getMonth() + i);
    const label = i === 0 ? "Hiện tại" : `Tháng ${month.getMonth() + 1}`;
    const value = Math.round(base * (1 + monthlyRate * i));
    return {
      name: label,
      value: value,
      interest: value - base,
    };
  });

  return (
    <div className={card}>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Dự báo tăng trưởng tài sản</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="size-3" /> +{(monthlyRate * 100 * 6).toFixed(1)}% / 6 tháng
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Mô phỏng giá trị tích lũy dựa trên các gói hiện tại</p>
        </div>
        <div className="text-slate-400" title="Số liệu ước tính theo lãi suất cố định">
          <Info className="size-4" />
        </div>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.5} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
              dy={10}
            />
            <YAxis
              hide
              domain={["dataMin - 100000", "dataMax + 100000"]}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-xl">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{item.name}</p>
                      <p className="num text-base font-black text-slate-900 dark:text-white">{formatVnd(item.value)}</p>
                      {item.interest > 0 && (
                        <p className="num text-xs font-bold text-emerald-600 dark:text-emerald-400">+{formatVnd(item.interest)} lãi</p>
                      )}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#2563eb"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorValue)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
