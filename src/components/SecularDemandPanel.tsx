"use client";

import { AlertTriangle, CheckCircle2, Compass, Cpu } from "lucide-react";
import type { EquityAnalysisResult } from "@/types/analysis";
import { SignalBreakdownChart } from "./FutureProofGauge";

interface SecularDemandPanelProps {
  data: EquityAnalysisResult;
}

export function SecularDemandPanel({ data }: SecularDemandPanelProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Future-Proof & Secular Demand Outlook
          </h2>
          <p className="text-xs text-slate-400">
            Executive AI synthesis, multi-signal scoring, long-term tailwinds,
            and structural risk profile
          </p>
        </div>
      </div>

      {/* Executive Summary + Signal Breakdown Chart */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
            <Cpu className="h-4 w-4" />
            <span>Executive Research Thesis</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-200">
            {data.executiveSummary}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 lg:col-span-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Compass className="h-4 w-4 text-emerald-400" />
            <span>Multi-Factor Signal Architecture</span>
          </div>
          <SignalBreakdownChart
            fundamentalScore={data.fundamentalScore}
            sentimentScore={data.sentimentScore}
            futureProofScore={data.futureProofScore}
            biasConfidence={data.biasConfidence}
          />
        </div>
      </div>

      {/* Side-by-side Tailwinds vs Risks */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Long-Term Tailwinds */}
        <div className="rounded-2xl border border-emerald-500/20 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-emerald-300">
                Long-Term Demand Tailwinds
              </h3>
              <p className="text-[11px] text-slate-400">
                Secular growth catalysts & competitive moat drivers
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {data.tailwinds.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-slate-800/70 bg-slate-950/50 p-3.5 text-xs leading-relaxed text-slate-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 font-mono text-[11px] font-bold text-emerald-300">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Structural Risks */}
        <div className="rounded-2xl border border-rose-500/20 bg-slate-900/70 p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className="rounded-lg bg-rose-500/15 p-2 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-rose-300">
                Structural & Fundamental Risks
              </h3>
              <p className="text-[11px] text-slate-400">
                Disruption vectors, cyclicality & valuation headwinds
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {data.risks.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-slate-800/70 bg-slate-950/50 p-3.5 text-xs leading-relaxed text-slate-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 font-mono text-[11px] font-bold text-rose-300">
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
