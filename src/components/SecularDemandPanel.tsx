"use client";

import { AlertTriangle, CheckCircle2, Compass, FileText } from "lucide-react";
import type { EquityAnalysisResult } from "@/types/analysis";

interface SecularDemandPanelProps {
  data: EquityAnalysisResult;
}

export function SecularDemandPanel({ data }: SecularDemandPanelProps) {
  const accentBorder =
    data.marketBias === "BUY_SIDE"
      ? "border-l-emerald-600 dark:border-l-emerald-400"
      : data.marketBias === "SELL_SIDE"
        ? "border-l-red-600 dark:border-l-rose-400"
        : "border-l-amber-500 dark:border-l-amber-400";

  const pillars = [
    {
      label: "Secular Demand",
      weight: "35%",
      score: data.futureProofPillars.secularDemandScore,
      hint: "5–10 yr core product & market growth",
    },
    {
      label: "Competitive Moat",
      weight: "25%",
      score: data.futureProofPillars.competitiveMoatScore,
      hint: "Pricing power, ROE & switching costs",
    },
    {
      label: "Disruption Resilience",
      weight: "25%",
      score: data.futureProofPillars.disruptionResilienceScore,
      hint: "AI & technological obsolescence shield",
    },
    {
      label: "Regulatory Health",
      weight: "15%",
      score: data.futureProofPillars.regulatoryHealthScore,
      hint: "Antitrust, tariff & compliance stability",
    },
  ];

  return (
    <section
      className="animate-fade-up space-y-4"
      style={{ animationDelay: "180ms" }}
    >
      <div>
        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-zinc-100">
          Executive Thesis & Secular Demand Outlook
        </h2>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          Institutional synthesis, 4-pillar Future-Proof breakdown, and
          long-term tailwinds vs. structural risks
        </p>
      </div>

      {/* Editorial Research Note Executive Summary */}
      <div
        className={`card-editorial border-l-4 ${accentBorder} rounded-2xl p-6 transition-colors duration-300`}
      >
        <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
          <FileText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Institutional Research Note</span>
        </div>
        <p className="text-sm leading-relaxed text-[#0F172A] sm:text-[15px] dark:text-zinc-200">
          {data.executiveSummary}
        </p>
      </div>

      {/* 4-Pillar Future-Proof Sub-Scores */}
      <div className="card-editorial rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-zinc-100">
              4-Pillar Future-Proof Demand Breakdown
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-zinc-400">
            Weighted Score: {data.futureProofScore}/100
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => {
            const barClass =
              p.score >= 75
                ? "bg-[#059669] dark:bg-emerald-400"
                : p.score >= 50
                  ? "bg-amber-500 dark:bg-amber-400"
                  : "bg-[#dc2626] dark:bg-rose-400";

            return (
              <div
                key={p.label}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-zinc-900/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-zinc-200">
                    {p.label}
                  </span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                    {p.weight}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono text-xl font-bold tabular-nums text-[#0F172A] dark:text-zinc-100">
                    {p.score}
                    <span className="text-xs font-normal text-slate-400 dark:text-zinc-500">
                      /100
                    </span>
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${barClass}`}
                    style={{ width: `${p.score}%` }}
                  />
                </div>

                <p className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400">
                  {p.hint}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* High-Contrast Split Columns: Secular Tailwinds vs Structural Risks */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card-editorial rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-emerald-800 dark:text-emerald-300">
                Secular Tailwinds
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Multi-year demand catalysts & competitive moats
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {data.tailwinds.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-emerald-600/15 bg-emerald-50/55 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-emerald-500/20 dark:bg-emerald-500/5 dark:text-zinc-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card-editorial rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="rounded-xl bg-red-50 p-2 text-red-700 dark:bg-rose-500/15 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-red-800 dark:text-rose-300">
                Structural Risks
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Disruption vectors, cyclicality & valuation headwinds
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {data.risks.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-red-600/15 bg-red-50/50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-rose-500/20 dark:bg-rose-500/5 dark:text-zinc-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-600/15 font-mono text-[11px] font-bold tabular-nums text-red-700 dark:bg-rose-500/20 dark:text-rose-300">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
