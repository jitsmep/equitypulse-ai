"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Database,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";
import type { EquityAnalysisResult, MarketBias } from "@/types/analysis";
import { FutureProofGauge } from "./FutureProofGauge";

interface HeroVerdictBannerProps {
  data: EquityAnalysisResult;
  isRefreshing: boolean;
  isWatchlisted: boolean;
  onRefresh: () => void;
  onToggleWatchlist: () => void;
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

const BIAS_STYLE: Record<
  MarketBias,
  {
    label: string;
    subtitle: string;
    containerClass: string;
    barClass: string;
    icon: typeof TrendingUp;
  }
> = {
  BUY_SIDE: {
    label: "BUY-SIDE BIAS",
    subtitle: "Accumulation Regime",
    containerClass:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    barClass: "bg-emerald-500",
    icon: TrendingUp,
  },
  SELL_SIDE: {
    label: "SELL-SIDE BIAS",
    subtitle: "Distribution Regime",
    containerClass: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    barClass: "bg-rose-500",
    icon: TrendingDown,
  },
  NEUTRAL: {
    label: "NEUTRAL BIAS",
    subtitle: "Balanced / Range-Bound",
    containerClass: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    barClass: "bg-amber-400",
    icon: Minus,
  },
};

export function HeroVerdictBanner({
  data,
  isRefreshing,
  isWatchlisted,
  onRefresh,
  onToggleWatchlist,
}: HeroVerdictBannerProps) {
  const bias = BIAS_STYLE[data.marketBias];
  const BiasIcon = bias.icon;
  const priceUp = (data.priceChangePercent ?? 0) >= 0;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-slate-950/95 p-6 shadow-2xl">
      {/* Subtle top-right glow matching bias */}
      <div
        className={`pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-3xl opacity-20 ${
          data.marketBias === "BUY_SIDE"
            ? "bg-emerald-500"
            : data.marketBias === "SELL_SIDE"
              ? "bg-rose-500"
              : "bg-amber-500"
        }`}
      />

      {/* Top meta toolbar */}
      <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200">
            {data.ticker}
          </span>
          {data.exchange && (
            <span className="rounded-md bg-slate-800/50 px-2 py-1 text-xs text-slate-400">
              {data.exchange}
            </span>
          )}
          {data.sector && (
            <span className="rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
              {data.sector}
            </span>
          )}
          {data.cached ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/60 px-2.5 py-0.5 text-[11px] text-slate-300">
              <Database className="h-3 w-3 text-sky-400" />
              Cached (6h TTL)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-300">
              <Sparkles className="h-3 w-3" />
              Live Snapshot
            </span>
          )}
          {data.analysisMode === "DETERMINISTIC_FALLBACK" && (
            <span
              title="Set GEMINI_API_KEY in .env to enable Gemini AI reasoning"
              className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] text-amber-300"
            >
              <ShieldAlert className="h-3 w-3" />
              Deterministic Mode
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleWatchlist}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              isWatchlisted
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-600 hover:text-white"
            }`}
          >
            {isWatchlisted ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                Watchlisted
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                Watchlist
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Main 3-column Hero Grid */}
      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left: Company & Price */}
        <div className="space-y-3 lg:col-span-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {data.companyName}
            </h1>
            {data.industry && (
              <p className="mt-0.5 text-xs text-slate-400">{data.industry}</p>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-3xl font-bold text-white sm:text-4xl">
              {formatPrice(data.currentPrice, data.currency)}
            </span>

            {data.priceChangePercent !== null && (
              <span
                className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                  priceUp
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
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

          <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2">
              <div className="text-[11px] text-slate-400">Market Cap</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-200">
                {formatMarketCap(data.marketCap, data.currency)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2">
              <div className="text-[11px] text-slate-400">52W Range</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-200">
                {data.fiftyTwoWeekLow !== null && data.fiftyTwoWeekHigh !== null
                  ? `${Math.round(data.fiftyTwoWeekLow)}–${Math.round(
                      data.fiftyTwoWeekHigh
                    )}`
                  : "N/A"}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2">
              <div className="text-[11px] text-slate-400">Mean Target</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-200">
                {formatPrice(data.analystTargetPrice, data.currency)}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Market Bias Badge + Confidence + Core Scores */}
        <div className="space-y-4 rounded-xl border border-slate-800/80 bg-slate-950/50 p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Institutional Positioning
            </span>
            <span className="font-mono text-xs text-slate-400">
              {new Date(data.analyzedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${bias.containerClass}`}
          >
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-slate-950/40 p-2">
                <BiasIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-bold tracking-wide">
                  {bias.label}
                </div>
                <div className="text-xs opacity-80">{bias.subtitle}</div>
              </div>
            </div>
          </div>

          {/* Confidence Meter */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Bias Confidence Meter</span>
              <span className="font-mono font-semibold text-slate-200">
                {data.biasConfidence}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${bias.barClass}`}
                style={{ width: `${data.biasConfidence}%` }}
              />
            </div>
          </div>

          {/* Fundamental vs Sentiment Quick Pills */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-lg bg-slate-900/80 px-3 py-2">
              <div className="text-[11px] text-slate-400">Fundamental Score</div>
              <div className="font-mono text-lg font-bold text-sky-300">
                {data.fundamentalScore}
                <span className="text-xs font-normal text-slate-500">/100</span>
              </div>
            </div>
            <div className="rounded-lg bg-slate-900/80 px-3 py-2">
              <div className="text-[11px] text-slate-400">News Sentiment</div>
              <div
                className={`font-mono text-lg font-bold ${
                  data.sentimentScore > 10
                    ? "text-emerald-300"
                    : data.sentimentScore < -10
                      ? "text-rose-300"
                      : "text-amber-300"
                }`}
              >
                {data.sentimentScore > 0 ? "+" : ""}
                {data.sentimentScore}
                <span className="text-xs font-normal text-slate-500"> pts</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Future-Proof Gauge */}
        <div className="lg:col-span-3">
          <FutureProofGauge
            score={data.futureProofScore}
            verdict={data.futureProofVerdict}
          />
        </div>
      </div>
    </section>
  );
}
