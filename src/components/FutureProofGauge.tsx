"use client";

import type { FutureProofVerdict } from "@/types/analysis";

interface FutureProofGaugeProps {
  score: number;
  verdict: FutureProofVerdict;
}

function getScorePresentation(clampedScore: number) {
  if (clampedScore >= 75) {
    return {
      label: "Highly Future-Proof",
      strokeClass: "stroke-[#059669] dark:stroke-emerald-500",
      badgeClass:
        "border-emerald-600/25 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
      description: "Durable secular tailwinds and strong AI/macro moat.",
    };
  }
  if (clampedScore >= 50) {
    return {
      label: "Moderate",
      strokeClass: "stroke-[#d97706] dark:stroke-amber-400",
      badgeClass:
        "border-amber-600/25 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
      description: "Balanced positioning; requires disciplined execution.",
    };
  }
  return {
    label: "Disruption Risk",
    strokeClass: "stroke-[#dc2626] dark:stroke-rose-500",
    badgeClass:
      "border-red-600/25 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    description: "Elevated structural or cyclical headwinds ahead.",
  };
}

export function FutureProofGauge({ score }: FutureProofGaugeProps) {
  const clampedScore = Math.max(
    0,
    Math.min(100, Math.round(Number(score) || 0))
  );
  const cfg = getScorePresentation(clampedScore);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (clampedScore / 100) * circumference;

  return (
    <div className="card-editorial flex h-full flex-col items-center justify-between rounded-2xl p-5 text-center transition-colors duration-300">
      <div className="flex w-full items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
          Future-Proof Demand
        </span>
        <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-zinc-500">
          0–100
        </span>
      </div>

      <div className="relative my-3 flex items-center justify-center">
        <svg
          className="h-36 w-36 -rotate-90"
          viewBox="0 0 128 128"
          role="img"
          aria-label={`Future-Proof Demand Score: ${clampedScore} out of 100`}
        >
          {/* Visible background track ring */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            strokeWidth="10"
            className="stroke-slate-200 dark:stroke-zinc-800"
          />
          {/* Accurate proportional progress arc */}
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeLinecap={clampedScore > 0 && clampedScore < 100 ? "round" : "butt"}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${cfg.strokeClass} transition-all duration-700 ease-out`}
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-bold tabular-nums text-[#0F172A] dark:text-zinc-100">
            {clampedScore}
          </span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-zinc-500">
            / 100
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${cfg.badgeClass}`}
        >
          {cfg.label}
        </span>
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
          {cfg.description}
        </p>
      </div>
    </div>
  );
}

interface CompositeSignalPanelProps {
  fundamentalScore: number;
  sentimentScore: number;
  futureProofScore: number;
  biasConfidence: number;
}

export function CompositeSignalPanel({
  fundamentalScore,
  sentimentScore,
  futureProofScore,
  biasConfidence,
}: CompositeSignalPanelProps) {
  const safeFundamental = Math.max(
    0,
    Math.min(100, Math.round(Number(fundamentalScore) || 0))
  );
  const safeSentiment = Math.max(
    -100,
    Math.min(100, Math.round(Number(sentimentScore) || 0))
  );
  const normalizedSentiment = Math.round((safeSentiment + 100) / 2);
  const safeFutureProof = Math.max(
    0,
    Math.min(100, Math.round(Number(futureProofScore) || 0))
  );
  const safeConfidence = Math.max(
    0,
    Math.min(100, Math.round(Number(biasConfidence) || 0))
  );

  const signals = [
    {
      label: "Fundamental Health",
      value: safeFundamental,
      display: `${safeFundamental}/100`,
      barClass:
        safeFundamental >= 70
          ? "bg-sky-600 dark:bg-sky-400"
          : safeFundamental >= 45
            ? "bg-amber-500 dark:bg-amber-400"
            : "bg-red-600 dark:bg-rose-400",
      subnote: "Profitability, leverage & cash flow",
    },
    {
      label: "News Sentiment",
      value: normalizedSentiment,
      display: `${safeSentiment > 0 ? "+" : ""}${safeSentiment} pts`,
      barClass:
        safeSentiment >= 10
          ? "bg-[#059669] dark:bg-emerald-400"
          : safeSentiment <= -10
            ? "bg-[#dc2626] dark:bg-rose-400"
            : "bg-amber-500 dark:bg-amber-400",
      subnote: "Google News headline polarity (-100 to +100)",
    },
    {
      label: "Secular Tailwinds",
      value: safeFutureProof,
      display: `${safeFutureProof}/100`,
      barClass:
        safeFutureProof >= 75
          ? "bg-[#059669] dark:bg-emerald-400"
          : safeFutureProof >= 50
            ? "bg-amber-500 dark:bg-amber-400"
            : "bg-[#dc2626] dark:bg-rose-400",
      subnote: "Long-term sector demand durability",
    },
  ];

  return (
    <div className="card-editorial flex h-full flex-col justify-between rounded-2xl p-5 transition-colors duration-300">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
          Composite Signal Breakdown
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
          Conviction {safeConfidence}%
        </span>
      </div>

      <div className="my-4 space-y-4">
        {signals.map((sig) => (
          <div key={sig.label} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-zinc-200">
                {sig.label}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-300">
                {sig.display}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${sig.barClass}`}
                style={{ width: `${sig.value}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500">
              {sig.subnote}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-white/5 dark:text-zinc-500">
        Live deterministic ratios + Gemini NLP synthesis
      </div>
    </div>
  );
}
