"use client";

import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  DollarSign,
  Info,
  Layers,
  Percent,
  Scale,
  TrendingUp,
} from "lucide-react";
import type {
  FundamentalKpiEvaluation,
  MetricHealthStatus,
} from "@/types/analysis";

interface FundamentalGridProps {
  kpis: FundamentalKpiEvaluation[];
  missingFields: string[];
  fundamentalScore: number;
  sectorBenchmarkLabel: string;
  verifiedMetricsCount: number;
  totalMetricsCount: number;
}

const STATUS_CONFIG: Record<
  MetricHealthStatus,
  {
    label: string;
    topAccent: string;
    badgeClass: string;
    dotClass: string;
    barClass: string;
  }
> = {
  HEALTHY: {
    label: "Healthy",
    topAccent: "border-t-2 border-t-emerald-600 dark:border-t-emerald-500",
    badgeClass:
      "border-emerald-600/20 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
    barClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  MODERATE: {
    label: "Moderate",
    topAccent: "border-t-2 border-t-amber-500 dark:border-t-amber-400",
    badgeClass:
      "border-amber-600/20 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    barClass: "bg-amber-500 dark:bg-amber-400",
  },
  WEAK: {
    label: "Weak",
    topAccent: "border-t-2 border-t-red-600 dark:border-t-rose-500",
    badgeClass:
      "border-red-600/20 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    dotClass: "bg-red-600 dark:bg-rose-400",
    barClass: "bg-red-600 dark:bg-rose-400",
  },
  UNAVAILABLE: {
    label: "Unavailable",
    topAccent: "border-t-2 border-t-slate-300 dark:border-t-zinc-700",
    badgeClass:
      "border-slate-200 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-400",
    dotClass: "bg-slate-400 dark:bg-zinc-500",
    barClass: "bg-slate-300 dark:bg-zinc-700",
  },
};

const KPI_ICONS: Record<FundamentalKpiEvaluation["key"], typeof TrendingUp> = {
  revenueGrowth: TrendingUp,
  roe: Percent,
  debtToEquity: Scale,
  operatingMargin: BarChart3,
  peRatio: Activity,
  freeCashFlow: DollarSign,
};

function getBenchmarkFill(kpi: FundamentalKpiEvaluation): {
  pct: number;
  thresholdLabel: string;
} {
  if (kpi.rawValue === null || kpi.status === "UNAVAILABLE") {
    return { pct: 0, thresholdLabel: "No filing figure" };
  }

  const scorePct =
    kpi.metricScore !== null && kpi.metricScore !== undefined
      ? kpi.metricScore
      : kpi.status === "HEALTHY"
        ? 88
        : kpi.status === "MODERATE"
          ? 62
          : 30;

  switch (kpi.key) {
    case "revenueGrowth":
      return { pct: scorePct, thresholdLabel: "Healthy >= 12%" };
    case "roe":
      return { pct: scorePct, thresholdLabel: "Sector-calibrated" };
    case "debtToEquity":
      return { pct: scorePct, thresholdLabel: "Sector-calibrated" };
    case "operatingMargin":
      return { pct: scorePct, thresholdLabel: "Sector-calibrated" };
    case "peRatio":
      return { pct: scorePct, thresholdLabel: "Growth-adjusted" };
    case "freeCashFlow":
      return { pct: scorePct, thresholdLabel: "Healthy > 0" };
  }
}

export function FundamentalGrid({
  kpis,
  missingFields,
  fundamentalScore,
  sectorBenchmarkLabel,
  verifiedMetricsCount,
  totalMetricsCount,
}: FundamentalGridProps) {
  return (
    <section
      className="animate-fade-up space-y-4"
      style={{ animationDelay: "110ms" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-zinc-100">
            Fundamental Health Diagnostics
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Sector-calibrated profitability, balance-sheet leverage, valuation,
            and cash generation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-white/10 dark:bg-[#121215] dark:text-zinc-300">
            <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>
              Sector Benchmark Applied:{" "}
              <strong className="font-semibold text-[#0F172A] dark:text-white">
                {sectorBenchmarkLabel}
              </strong>
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-white/10 dark:bg-[#121215] dark:text-zinc-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              Data Completeness:{" "}
              <strong className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {verifiedMetricsCount}/{totalMetricsCount}
              </strong>{" "}
              Metrics Verified
            </span>
          </span>

          <div className="card-editorial flex items-center gap-2 rounded-full px-3.5 py-1 text-xs">
            <span className="text-slate-500 dark:text-zinc-400">Score</span>
            <span className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-sky-300">
              {fundamentalScore}/100
            </span>
          </div>
        </div>
      </div>

      {missingFields.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs dark:border-white/10 dark:bg-[#121215] dark:text-zinc-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <span>
            Dynamic re-weighting active: Yahoo Finance did not report{" "}
            <span className="font-semibold text-[#0F172A] dark:text-white">
              {missingFields.join(", ")}
            </span>{" "}
            for this issuer. Missing fields were excluded from the denominator
            and weights redistributed across verified metrics.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const cfg = STATUS_CONFIG[kpi.status];
          const Icon = KPI_ICONS[kpi.key];
          const benchmark = getBenchmarkFill(kpi);

          return (
            <div
              key={kpi.key}
              className={`card-editorial ${cfg.topAccent} rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
                  <Icon className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  <span>{kpi.label}</span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
                  {cfg.label}
                </span>
              </div>

              <div className="mt-3 font-mono text-2xl font-bold tabular-nums tracking-tight text-[#0F172A] dark:text-zinc-100">
                {kpi.formattedValue}
              </div>

              <div className="mt-3 space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${cfg.barClass}`}
                    style={{ width: `${benchmark.pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-zinc-500">
                  <span className="flex items-center gap-1 truncate">
                    {kpi.status === "UNAVAILABLE" && (
                      <AlertCircle className="h-3 w-3 shrink-0" />
                    )}
                    {kpi.benchmarkNote}
                  </span>
                  <span className="shrink-0 font-mono text-[10px]">
                    {benchmark.thresholdLabel}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
