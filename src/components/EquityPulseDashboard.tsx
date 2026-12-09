"use client";

import { useCallback, useEffect, useState, FormEvent } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  LineChart,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { EquityAnalysisResult, WatchlistEntry } from "@/types/analysis";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { HeroVerdictBanner } from "./HeroVerdictBanner";
import { FundamentalGrid } from "./FundamentalGrid";
import { SecularDemandPanel } from "./SecularDemandPanel";
import { NewsSentimentFeed } from "./NewsSentimentFeed";

const QUICK_TICKERS = [
  { ticker: "TCS.NS", label: "TCS (NSE)" },
  { ticker: "RELIANCE.NS", label: "Reliance (NSE)" },
  { ticker: "NVDA", label: "NVIDIA" },
  { ticker: "MSFT", label: "Microsoft" },
  { ticker: "AAPL", label: "Apple" },
  { ticker: "HDFCBANK.NS", label: "HDFC Bank (NSE)" },
];

const LOCAL_WATCHLIST_KEY = "equitypulse_watchlist_v1";

export function EquityPulseDashboard() {
  const [query, setQuery] = useState("");
  const [activeTicker, setActiveTicker] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<EquityAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [dbWatchlistAvailable, setDbWatchlistAvailable] = useState(true);

  // Load watchlist on mount (DB first, fallback to localStorage)
  useEffect(() => {
    let cancelled = false;
    async function loadWatchlist() {
      try {
        const res = await fetch("/api/watchlist");
        const json = (await res.json()) as {
          items?: WatchlistEntry[];
          dbAvailable?: boolean;
        };
        if (!cancelled) {
          if (json.dbAvailable && Array.isArray(json.items)) {
            setWatchlist(json.items);
            setDbWatchlistAvailable(true);
            return;
          }
          setDbWatchlistAvailable(false);
        }
      } catch {
        if (!cancelled) setDbWatchlistAvailable(false);
      }

      if (!cancelled) {
        try {
          const raw = localStorage.getItem(LOCAL_WATCHLIST_KEY);
          if (raw) {
            setWatchlist(JSON.parse(raw) as WatchlistEntry[]);
          }
        } catch {
          // Ignore storage error
        }
      }
    }
    loadWatchlist();
    return () => {
      cancelled = true;
    };
  }, []);

  const runAnalysis = useCallback(
    async (rawTicker: string, forceRefresh = false) => {
      const normalized = rawTicker.trim().toUpperCase();
      if (!normalized) return;

      setQuery(normalized);
      setActiveTicker(normalized);
      setError(null);

      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
        setAnalysis(null);
      }

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker: normalized, forceRefresh }),
        });

        const payload = (await response.json()) as EquityAnalysisResult & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(
            payload.error || `Failed to analyze ticker ${normalized}`
          );
        }

        setAnalysis(payload);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while analyzing the equity.";
        setError(message);
        if (!forceRefresh) {
          setAnalysis(null);
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runAnalysis(query, false);
  };

  const isWatchlisted = Boolean(
    analysis && watchlist.some((item) => item.ticker === analysis.ticker)
  );

  const handleToggleWatchlist = async () => {
    if (!analysis) return;

    if (isWatchlisted) {
      const updated = watchlist.filter((w) => w.ticker !== analysis.ticker);
      setWatchlist(updated);

      if (dbWatchlistAvailable) {
        await fetch(
          `/api/watchlist?ticker=${encodeURIComponent(analysis.ticker)}`,
          { method: "DELETE" }
        ).catch(() => null);
      } else {
        try {
          localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }
      return;
    }

    const newItem: WatchlistEntry = {
      id: analysis.ticker,
      ticker: analysis.ticker,
      companyName: analysis.companyName,
      sector: analysis.sector,
      addedAt: new Date().toISOString(),
    };

    const updated = [
      newItem,
      ...watchlist.filter((w) => w.ticker !== analysis.ticker),
    ];
    setWatchlist(updated);

    if (dbWatchlistAvailable) {
      try {
        const res = await fetch("/api/watchlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticker: analysis.ticker,
            companyName: analysis.companyName,
            sector: analysis.sector,
          }),
        });
        const json = (await res.json()) as {
          item?: WatchlistEntry;
          dbAvailable?: boolean;
        };
        if (json.item) {
          setWatchlist((prev) => [
            json.item!,
            ...prev.filter((w) => w.ticker !== json.item!.ticker),
          ]);
        }
      } catch {
        // Keep optimistic item
      }
    } else {
      try {
        localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19]">
      {/* Sticky Top Institutional Navbar & Search */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Brand */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold tracking-tight text-white">
                      EquityPulse
                    </span>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      AI
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Fundamental & News-Sentiment Market Bias Analyzer
                  </p>
                </div>
              </div>
            </div>

            {/* Search Input */}
            <form
              onSubmit={handleSubmit}
              className="flex w-full max-w-xl items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter ticker (e.g., NVDA, AAPL, TCS.NS, RELIANCE.NS)..."
                  aria-label="Stock ticker symbol"
                  className="w-full rounded-xl border border-slate-700/90 bg-slate-900/90 py-2.5 pl-10 pr-9 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Analyze</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Quick Ticker Chips + Watchlist Strip */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Quick Tickers:
            </span>
            {QUICK_TICKERS.map((chip) => {
              const isSelected = activeTicker === chip.ticker;
              return (
                <button
                  key={chip.ticker}
                  type="button"
                  onClick={() => runAnalysis(chip.ticker, false)}
                  disabled={loading}
                  className={`rounded-full border px-3 py-1 font-mono text-xs transition ${
                    isSelected
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  {chip.ticker}
                </button>
              );
            })}

            {watchlist.length > 0 && (
              <>
                <span className="ml-2 hidden text-slate-700 sm:inline">|</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-sky-400">
                  <Bookmark className="h-3 w-3" />
                  Watchlist:
                </span>
                {watchlist.slice(0, 6).map((item) => (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => runAnalysis(item.ticker, false)}
                    disabled={loading}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-xs transition ${
                      activeTicker === item.ticker
                        ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                        : "border-sky-500/20 bg-sky-500/5 text-sky-300/80 hover:border-sky-500/40 hover:text-sky-200"
                    }`}
                  >
                    {item.ticker}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {loading && <DashboardSkeleton />}

        {!loading && error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-rose-100">
                  Analysis Request Could Not Complete
                </h2>
                <p className="text-xs leading-relaxed text-rose-200/90">
                  {error}
                </p>
                <p className="pt-1 text-[11px] text-rose-300/75">
                  Tip: Use <span className="font-mono">.NS</span> for Indian NSE
                  tickers (e.g., <span className="font-mono">TCS.NS</span>,{" "}
                  <span className="font-mono">RELIANCE.NS</span>) and standard
                  symbols for US equities (e.g.,{" "}
                  <span className="font-mono">NVDA</span>,{" "}
                  <span className="font-mono">AAPL</span>).
                </p>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && analysis && (
          <div className="space-y-6">
            <HeroVerdictBanner
              data={analysis}
              isRefreshing={isRefreshing}
              isWatchlisted={isWatchlisted}
              onRefresh={() => runAnalysis(analysis.ticker, true)}
              onToggleWatchlist={handleToggleWatchlist}
            />

            <FundamentalGrid
              kpis={analysis.kpis}
              missingFields={analysis.missingFields}
              fundamentalScore={analysis.fundamentalScore}
            />

            <SecularDemandPanel data={analysis} />

            <NewsSentimentFeed
              headlines={analysis.headlineSentiments}
              sentimentScore={analysis.sentimentScore}
            />
          </div>
        )}

        {!loading && !error && !analysis && (
          <div className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/80 to-slate-950/90 p-8 sm:p-12">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Hybrid Quantitative + Gemini AI Research Engine
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Institutional Market Bias & Secular Demand Intelligence
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
                Search any US or Indian NSE stock symbol to evaluate Buy-Side vs.
                Sell-Side institutional bias, balance-sheet health, live Google
                News polarity, and a 0–100 Future-Proof Demand Rating.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {QUICK_TICKERS.map((item) => (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => runAnalysis(item.ticker, false)}
                    className="group flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-left transition hover:border-emerald-500/40 hover:bg-slate-900"
                  >
                    <div>
                      <div className="font-mono text-sm font-bold text-white group-hover:text-emerald-300">
                        {item.ticker}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {item.label}
                      </div>
                    </div>
                    <LineChart className="h-4 w-4 text-slate-500 transition group-hover:text-emerald-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Educational Disclaimer Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-start gap-2 sm:items-center">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 sm:mt-0" />
            <span>
              <strong className="font-medium text-slate-300">
                Educational Disclaimer:
              </strong>{" "}
              EquityPulse AI is an academic decision-support & NLP analytics
              tool. Outputs do not constitute financial, investment, or trading
              advice.
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Data: Yahoo Finance • Google News RSS • Gemini AI
          </span>
        </div>
      </footer>
    </div>
  );
}
