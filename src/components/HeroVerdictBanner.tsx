"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Database,
  FileDown,
  Minus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { EquityAnalysisResult, MarketBias } from "@/types/analysis";
import { CompositeSignalPanel, FutureProofGauge } from "./FutureProofGauge";

interface HeroVerdictBannerProps {
  data: EquityAnalysisResult;
  isRefreshing: boolean;
  isWatchlisted: boolean;
  onRefresh: () => void;
  onToggleWatchlist: () => void;
  onOpenAudit: () => void;
  onExportPdf: () => void;
}

function formatPrice(value: number | null, currency: string | null): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  const symbol =
    currency === "INR"
      ? "₹"
      : currency === "EUR"
        ? "€"
        : currency === "GBP"
          ? "£"
          : "$";
  return `${symbol}${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMarketCap(value: number | null, currency: string | null): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  const symbol = currency === "INR" ? "₹" : "$";
  if (currency === "INR") {
    const crores = value / 1e7;
    if (crores >= 100000) return `${symbol}${(crores / 100000).toFixed(2)}L Cr`;
    if (crores >= 1000) return `${symbol}${(crores / 1000).toFixed(1)}K Cr`;
    return `${symbol}${crores.toFixed(0)} Cr`;
  }
  if (value >= 1e12) return `${symbol}${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `${symbol}${(value / 1e9).toFixed(2)}B`;
  return `${symbol}${(value / 1e6).toFixed(1)}M`;
}

function formatExchangeLabel(exchange: string | null, ticker: string): string {
  if (ticker.endsWith(".NS")) return "NSE";
  if (ticker.endsWith(".BO")) return "BSE";
  if (!exchange) return "EQUITY";
  if (exchange.toLowerCase().includes("nasdaq")) return "NASDAQ";
  if (exchange.toLowerCase().includes("nyse")) return "NYSE";
  return exchange.toUpperCase();
}

const BIAS_CONFIG: Record<
  MarketBias,
  {
    label: string;
    pillClass: string;
    barClass: string;
    glowClass: string;
    icon: typeof TrendingUp;
  }
> = {
  BUY_SIDE: {
    label: "BUY-SIDE ACCUMULATION",
    pillClass:
      "border-emerald-600/25 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
    barClass: "bg-emerald-600 dark:bg-emerald-400",
    glowClass: "dark:bg-emerald-500/10",
    icon: TrendingUp,
  },
  SELL_SIDE: {
    label: "SELL-SIDE DISTRIBUTION",
    pillClass:
      "border-red-600/25 bg-red-50 text-red-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
    barClass: "bg-red-600 dark:bg-rose-400",
    glowClass: "dark:bg-rose-500/10",
    icon: TrendingDown,
  },
  NEUTRAL: {
    label: "NEUTRAL POSITIONING",
    pillClass:
      "border-amber-600/25 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
    barClass: "bg-amber-500 dark:bg-amber-400",
    glowClass: "dark:bg-amber-500/10",
    icon: Minus,
  },
};

export function HeroVerdictBanner({
  data,
  isRefreshing,
  isWatchlisted,
  onRefresh,
  onToggleWatchlist,
  onOpenAudit,
  onExportPdf,
}: HeroVerdictBannerProps) {
  const bias = BIAS_CONFIG[data.marketBias];
  const BiasIcon = bias.icon;
  const priceUp = (data.priceChangePercent ?? 0) >= 0;
  const exchangeLabel = formatExchangeLabel(data.exchange, data.ticker);

  return (
    <section
      className="animate-fade-up grid grid-cols-1 gap-4 lg:grid-cols-12"
      style={{ animationDelay: "40ms" }}
    >
      {/* Bento Card 1 (Left, 5 cols): Company & Market Bias Card */}
      <div className="card-editorial relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 lg:col-span-5">
        {/* Ambient radial spotlight behind hero card in dark mode */}
        <div
          className={`pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full blur-3xl opacity-0 transition-opacity dark:opacity-100 ${bias.glowClass}`}
        />

        {/* Top Badges & Controls */}
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F172A] dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200">
              {data.ticker}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">
              {exchangeLabel}
            </span>
            {data.cached ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400">
                <Database className="h-2.5 w-2.5 text-sky-600 dark:text-sky-400" />
                Cached 6h
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
                <Sparkles className="h-2.5 w-2.5" />
                Live
              </span>
            )}
            {data.analysisMode === "AI_HYBRID" ? (
              <span
                title="Live Gemini AI + deterministic fundamental scoring active"
                className="inline-flex items-center gap-1 rounded-full border border-indigo-600/20 bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                AI_HYBRID
              </span>
            ) : (
              <span
                title="Set GEMINI_API_KEY in .env to enable Gemini AI reasoning"
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
              >
                <ShieldAlert className="h-2.5 w-2.5" />
                DETERMINISTIC_FALLBACK
              </span>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenAudit}
              title="Audit sector weights and scoring equations"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/20"
            >
              <Calculator className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Audit Formula
            </button>

            <button
              type="button"
              onClick={onToggleWatchlist}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                isWatchlisted
                  ? "border-emerald-600/30 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/20"
              }`}
            >
              {isWatchlisted ? (
                <>
                  <BookmarkCheck className="h-3 w-3" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="h-3 w-3" />
                  Save
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              title="Export A4 PDF Research Brief"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A] dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/20"
            >
              <FileDown className="h-3 w-3" />
              Export PDF
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Force live refresh (bypass 6-hour cache)"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A] disabled:opacity-50 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/20"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Company Title & Live Tabular Price */}
        <div className="relative my-5 space-y-2.5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] sm:text-[26px] dark:text-zinc-100">
              {data.companyName}
            </h1>
            {(data.sector || data.industry) && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                {[data.sector, data.industry].filter(Boolean).join(" • ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="font-mono text-3xl font-bold tabular-nums tracking-tight text-[#0F172A] sm:text-4xl dark:text-white">
              {formatPrice(data.currentPrice, data.currency)}
            </span>

            {data.priceChangePercent !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                  priceUp
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-red-50 text-red-700 dark:bg-rose-500/15 dark:text-rose-300"
                }`}
              >
                {priceUp ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {priceUp ? "+" : ""}
                {data.priceChangePercent.toFixed(2)}%
              </span>
            )}
          </div>
        </div>

        {/* Tactile Bias Pill + Animated Confidence Bar */}
        <div className="relative space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-zinc-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${bias.pillClass}`}
            >
              <BiasIcon className="h-3.5 w-3.5" />
              {bias.label}
            </span>

            <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-300">
              {data.biasConfidence}% Confidence
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${bias.barClass}`}
              style={{ width: `${data.biasConfidence}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
            <div>
              <span className="text-slate-400 dark:text-zinc-500">Mkt Cap</span>
              <div className="font-mono font-semibold tabular-nums text-slate-700 dark:text-zinc-200">
                {formatMarketCap(data.marketCap, data.currency)}
              </div>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500">52W Range</span>
              <div className="font-mono font-semibold tabular-nums text-slate-700 dark:text-zinc-200">
                {data.fiftyTwoWeekLow !== null && data.fiftyTwoWeekHigh !== null
                  ? `${Math.round(data.fiftyTwoWeekLow)}–${Math.round(
                      data.fiftyTwoWeekHigh
                    )}`
                  : "N/A"}
              </div>
            </div>
            <div>
              <span className="text-slate-400 dark:text-zinc-500">Target</span>
              <div className="font-mono font-semibold tabular-nums text-slate-700 dark:text-zinc-200">
                {formatPrice(data.analystTargetPrice, data.currency)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Card 2 (Center, 3 cols): Future-Proof Demand Radial Ring */}
      <div className="lg:col-span-3">
        <FutureProofGauge
          score={data.futureProofScore}
          verdict={data.futureProofVerdict}
        />
      </div>

      {/* Bento Card 3 (Right, 4 cols): Composite Signal Breakdown */}
      <div className="lg:col-span-4">
        <CompositeSignalPanel
          fundamentalScore={data.fundamentalScore}
          sentimentScore={data.sentimentScore}
          futureProofScore={data.futureProofScore}
          biasConfidence={data.biasConfidence}
        />
      </div>
    </section>
  );
}
