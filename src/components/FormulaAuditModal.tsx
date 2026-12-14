"use client";

import { Calculator, Info, X } from "lucide-react";
import type { EquityAnalysisResult } from "@/types/analysis";

interface FormulaAuditModalProps {
  open: boolean;
  data: EquityAnalysisResult;
  onClose: () => void;
}

export function FormulaAuditModal({
  open,
  data,
  onClose,
}: FormulaAuditModalProps) {
  if (!open) return null;

  const normalizedSentiment = Math.round((data.sentimentScore + 100) / 2);
  const hybridComposite =
    0.6 * data.fundamentalScore + 0.4 * normalizedSentiment;

  const p = data.futureProofPillars;
  const futureProofExact =
    0.35 * p.secularDemandScore +
    0.25 * p.competitiveMoatScore +
    0.25 * p.disruptionResilienceScore +
    0.15 * p.regulatoryHealthScore;

  const hasReweighting = data.kpis.some(
    (k) =>
      (k.baseWeight ?? 0) > 0 &&
      Math.abs((k.appliedWeight ?? 0) - (k.baseWeight ?? 0)) > 0.005
  );

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs dark:bg-black/75"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="formula-audit-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#121215]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="formula-audit-title"
                className="font-display text-base font-bold text-[#0F172A] dark:text-zinc-100"
              >
                Scoring Formula Audit — {data.ticker}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Sector Benchmark: {data.sectorBenchmarkLabel} •{" "}
                {data.verifiedMetricsCount}/{data.totalMetricsCount} Metrics
                Verified
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close formula audit"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-6 overflow-y-auto p-6">
          {/* 1. Sector-Calibrated KPI Weights Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-zinc-100">
                1. Sector-Calibrated Fundamental KPI Weights
              </h3>
              {hasReweighting && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                  <Info className="h-3 w-3" />
                  Dynamic missing-field re-weighting applied
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-zinc-900/80 dark:text-zinc-400">
                  <tr>
                    <th className="px-3.5 py-2.5">KPI Metric</th>
                    <th className="px-3.5 py-2.5">Value</th>
                    <th className="px-3.5 py-2.5 text-right">Base Wt</th>
                    <th className="px-3.5 py-2.5 text-right">Applied Wt</th>
                    <th className="px-3.5 py-2.5 text-right">Points</th>
                    <th className="px-3.5 py-2.5 text-right">Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {data.kpis.map((kpi) => {
                    const basePct = Math.round((kpi.baseWeight ?? 0) * 100);
                    const appliedPct = Math.round(
                      (kpi.appliedWeight ?? 0) * 100
                    );
                    const score = kpi.metricScore;
                    const contrib =
                      score !== null && score !== undefined
                        ? ((kpi.appliedWeight ?? 0) * score).toFixed(1)
                        : "—";

                    return (
                      <tr
                        key={kpi.key}
                        className="text-slate-700 dark:text-zinc-300"
                      >
                        <td className="px-3.5 py-2.5 font-medium">
                          {kpi.label}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums">
                          {kpi.formattedValue}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-zinc-400">
                          {basePct}%
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums">
                          {appliedPct}%
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                          {score !== null && score !== undefined
                            ? `${score}/100`
                            : "Excluded"}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {contrib}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Hybrid Market Bias Equation */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-zinc-900/60">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-zinc-100">
              2. Hybrid Market Bias Equation
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Combines sector-calibrated fundamental health (60%) with
              recency-weighted news polarity normalized to 0–100 (40%):
            </p>
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-mono text-xs tabular-nums text-[#0F172A] dark:border-white/10 dark:bg-[#09090B] dark:text-zinc-200">
              (0.60 × {data.fundamentalScore}) + (0.40 × {normalizedSentiment}) ={" "}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {hybridComposite.toFixed(1)} / 100
              </strong>{" "}
              → <span className="font-bold">{data.marketBias}</span>
            </div>
          </div>

          {/* 3. 4-Pillar Future-Proof Weighted Equation */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-zinc-900/60">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-zinc-100">
              3. 4-Pillar Future-Proof Demand Equation
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Deterministic weighted average of the 4 evaluated durability
              pillars:
            </p>
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 font-mono text-xs leading-relaxed tabular-nums text-[#0F172A] dark:border-white/10 dark:bg-[#09090B] dark:text-zinc-200">
              (0.35 × {p.secularDemandScore}) + (0.25 ×{" "}
              {p.competitiveMoatScore}) + (0.25 × {p.disruptionResilienceScore}
              ) + (0.15 × {p.regulatoryHealthScore}) ={" "}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {futureProofExact.toFixed(1)} → {data.futureProofScore} / 100
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
