"use client";

import { useSyncExternalStore } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import type { FutureProofVerdict } from "@/types/analysis";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

interface FutureProofGaugeProps {
  score: number;
  verdict: FutureProofVerdict;
}

const VERDICT_CONFIG: Record<
  FutureProofVerdict,
  { label: string; color: string; badgeClass: string }
> = {
  HIGHLY_FUTURE_PROOF: {
    label: "Highly Future-Proof",
    color: "#10b981",
    badgeClass:
      "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  MODERATE_ADAPTATION_NEEDED: {
    label: "Moderate Adaptation Needed",
    color: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  HIGH_DISRUPTION_RISK: {
    label: "High Disruption Risk",
    color: "#f43f5e",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};

export function FutureProofGauge({ score, verdict }: FutureProofGaugeProps) {
  const mounted = useIsClient();

  const clamped = Math.max(0, Math.min(100, score));
  const cfg = VERDICT_CONFIG[verdict];
  const data = [
    { name: "Score", value: clamped },
    { name: "Remaining", value: 100 - clamped },
  ];

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/60 p-4">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        Future-Proof Demand
      </span>

      <div className="relative mt-2 h-32 w-44">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="78%"
                startAngle={180}
                endAngle={0}
                innerRadius={52}
                outerRadius={68}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                <Cell fill={cfg.color} />
                <Cell fill="#1e293b" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-slate-900/50" />
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center">
          <div className="font-mono text-3xl font-bold tracking-tight text-slate-100">
            {clamped}
            <span className="text-sm font-normal text-slate-500">/100</span>
          </div>
        </div>
      </div>

      <span
        className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.badgeClass}`}
      >
        {cfg.label}
      </span>
    </div>
  );
}

interface SignalBreakdownChartProps {
  fundamentalScore: number;
  sentimentScore: number;
  futureProofScore: number;
  biasConfidence: number;
}

export function SignalBreakdownChart({
  fundamentalScore,
  sentimentScore,
  futureProofScore,
  biasConfidence,
}: SignalBreakdownChartProps) {
  const mounted = useIsClient();

  // Normalize sentimentScore (-100..+100) to 0..100 scale for side-by-side comparison
  const normalizedSentiment = Math.round((sentimentScore + 100) / 2);

  const chartData = [
    { name: "Fundamentals", value: fundamentalScore, fill: "#38bdf8" },
    { name: "News Polarity", value: normalizedSentiment, fill: "#a855f7" },
    { name: "Future-Proof", value: futureProofScore, fill: "#10b981" },
    { name: "Conviction", value: biasConfidence, fill: "#f59e0b" },
  ];

  return (
    <div className="h-44 w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
          >
            <XAxis
              type="number"
              domain={[0, 100]}
              tick={{ fill: "#64748b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tick={{ fill: "#cbd5e1", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "8px",
                color: "#f1f5f9",
                fontSize: "12px",
              }}
              formatter={(value) => [`${String(value ?? 0)} / 100`, "Score"]}
            />
            <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={16}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full animate-pulse rounded-lg bg-slate-900/50" />
      )}
    </div>
  );
}
