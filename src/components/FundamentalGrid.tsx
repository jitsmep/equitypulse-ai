"use client";

import {
  Activity,
  AlertCircle,
  BarChart3,
  DollarSign,
  Info,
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
}

const STATUS_CONFIG: Record<
  MetricHealthStatus,
  { label: string; badgeClass: string; dotClass: string; borderHover: string }
> = {
  HEALTHY: {
    label: "Healthy",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    dotClass: "bg-emerald-400",
    borderHover: "hover:border-emerald-500/40",
  },
  MODERATE: {
    label: "Moderate",
    badgeClass: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    dotClass: "bg-amber-400",
    borderHover: "hover:border-amber-500/40",
  },
  WEAK: {
    label: "Weak",
    badgeClass: "border-rose-500/30 bg-rose-500/15 text-rose-300",
    dotClass: "bg-rose-400",
    borderHover: "hover:border-rose-500/40",
  },
  UNAVAILABLE: {
    label: "Unavailable",
    badgeClass: "border-slate-700 bg-slate-800/80 text-slate-400",
    dotClass: "bg-slate-500",
    borderHover: "hover:border-slate-700",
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

export function FundamentalGrid({
  kpis,
  missingFields,
  fundamentalScore,
}: FundamentalGridProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Fundamental Health Diagnostics
          </h2>
          <p className="text-xs text-slate-400">
            Core profitability, balance-sheet leverage, valuation, and cash
            generation indicators
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-1.5 text-xs">
          <span className="text-slate-400">Composite Health:</span>
          <span className="font-mono font-bold text-sky-300">
            {fundamentalScore}/100
          </span>
        </div>
      </div>

      {missingFields.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-xs text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <span>
            Graceful fallback applied: Yahoo Finance did not report{" "}
            <span className="font-medium text-slate-100">
              {missingFields.join(", ")}
            </span>{" "}
            for this issuer (common for banking/financial firms or regional
            filings). Remaining ratios were re-weighted automatically.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const cfg = STATUS_CONFIG[kpi.status];
          const Icon = KPI_ICONS[kpi.key];
          return (
            <div
              key={kpi.key}
              className={`rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 transition ${cfg.borderHover}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Icon className="h-4 w-4 text-slate-400" />
                  <span>{kpi.label}</span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cfg.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
                  {cfg.label}
                </span>
              </div>

              <div className="mt-3 font-mono text-2xl font-bold tracking-tight text-white">
                {kpi.formattedValue}
              </div>

              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                {kpi.status === "UNAVAILABLE" && (
                  <AlertCircle className="h-3.5 w-3.5 text-slate-500" />
                )}
                {kpi.benchmarkNote}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
