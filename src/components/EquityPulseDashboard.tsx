"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  LineChart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { EquityAnalysisResult, WatchlistEntry } from "@/types/analysis";
import { TopNavbar } from "./TopNavbar";
import { WatchlistDrawer } from "./WatchlistDrawer";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { HeroVerdictBanner } from "./HeroVerdictBanner";
import { FundamentalGrid } from "./FundamentalGrid";
import { SecularDemandPanel } from "./SecularDemandPanel";
import { NewsSentimentFeed } from "./NewsSentimentFeed";
import { FormulaAuditModal } from "./FormulaAuditModal";

const QUICK_TICKERS = [
  { ticker: "TCS.NS", label: "TCS", exchange: "NSE" },
  { ticker: "RELIANCE.NS", label: "Reliance", exchange: "NSE" },
  { ticker: "NVDA", label: "NVIDIA", exchange: "NASDAQ" },
  { ticker: "MSFT", label: "Microsoft", exchange: "NASDAQ" },
  { ticker: "AAPL", label: "Apple", exchange: "NASDAQ" },
  { ticker: "HDFCBANK.NS", label: "HDFC Bank", exchange: "NSE" },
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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);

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

  const removeWatchlistTicker = async (ticker: string) => {
    const updated = watchlist.filter((w) => w.ticker !== ticker);
    setWatchlist(updated);

    if (dbWatchlistAvailable) {
      await fetch(`/api/watchlist?ticker=${encodeURIComponent(ticker)}`, {
        method: "DELETE",
      }).catch(() => null);
    } else {
      try {
        localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }
  };

  const isWatchlisted = Boolean(
    analysis && watchlist.some((item) => item.ticker === analysis.ticker)
  );

  const handleToggleWatchlist = async () => {
    if (!analysis) return;

    if (isWatchlisted) {
      await removeWatchlistTicker(analysis.ticker);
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
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-[#0F172A] transition-colors duration-300 dark:bg-[#09090B] dark:text-zinc-100">
      <TopNavbar
        query={query}
        loading={loading}
        watchlist={watchlist}
        onQueryChange={setQuery}
        onSelectTicker={(ticker) => runAnalysis(ticker, false)}
        onOpenWatchlist={() => setDrawerOpen(true)}
        onResetHome={() => {
          setAnalysis(null);
          setActiveTicker(null);
          setError(null);
          setQuery("");
        }}
      />

      <WatchlistDrawer
        open={drawerOpen}
        items={watchlist}
        activeTicker={activeTicker}
        onClose={() => setDrawerOpen(false)}
        onSelectTicker={(ticker) => runAnalysis(ticker, false)}
        onRemoveTicker={removeWatchlistTicker}
      />

      {/* Quick Ticker Strip */}
      <div className="no-print border-b border-slate-200/70 bg-white/60 backdrop-blur-sm dark:border-white/5 dark:bg-[#09090B]/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Quick Tickers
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
                    ? "border-emerald-600/40 bg-emerald-50 font-semibold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A] dark:border-white/10 dark:bg-[#121215] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-zinc-200"
                }`}
              >
                {chip.ticker}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {loading && <DashboardSkeleton />}

        {!loading && error && (
          <div className="animate-fade-up rounded-2xl border border-red-200 bg-red-50/80 p-6 text-red-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-rose-400" />
              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold">
                  Analysis Request Could Not Complete
                </h2>
                <p className="text-xs leading-relaxed opacity-90">{error}</p>
                <p className="pt-1 text-[11px] opacity-75">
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
          <div className="space-y-8">
            {/* Institutional Print Header (visible only in PDF export) */}
            <div className="print-only border-b-2 border-slate-900 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                    EquityPulse AI • Institutional Research Brief
                  </div>
                  <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                    {analysis.companyName} ({analysis.ticker})
                  </h1>
                </div>
                <div className="text-right font-mono text-xs text-slate-600">
                  <div>
                    Generated:{" "}
                    {new Date(analysis.analyzedAt).toLocaleString()}
                  </div>
                  <div>Benchmark: {analysis.sectorBenchmarkLabel}</div>
                </div>
              </div>
            </div>

            <HeroVerdictBanner
              data={analysis}
              isRefreshing={isRefreshing}
              isWatchlisted={isWatchlisted}
              onRefresh={() => runAnalysis(analysis.ticker, true)}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenAudit={() => setAuditOpen(true)}
              onExportPdf={() => window.print()}
            />

            <FundamentalGrid
              kpis={analysis.kpis}
              missingFields={analysis.missingFields}
              fundamentalScore={analysis.fundamentalScore}
              sectorBenchmarkLabel={analysis.sectorBenchmarkLabel}
              verifiedMetricsCount={analysis.verifiedMetricsCount}
              totalMetricsCount={analysis.totalMetricsCount}
            />

            <SecularDemandPanel data={analysis} />

            <NewsSentimentFeed
              headlines={analysis.headlineSentiments}
              sentimentScore={analysis.sentimentScore}
            />

            <FormulaAuditModal
              open={auditOpen}
              data={analysis}
              onClose={() => setAuditOpen(false)}
            />
          </div>
        )}

        {!loading && !error && !analysis && (
          <div className="animate-fade-up card-editorial relative overflow-hidden rounded-3xl p-8 sm:p-12">
            {/* Subtle ambient spotlight */}
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/15" />

            <div className="relative mx-auto max-w-3xl text-center">
              <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Hybrid Quantitative + Gemini AI Research Engine
              </div>

              <h1 className="font-display text-3xl font-extrabold text-[#0F172A] sm:text-4xl dark:text-white">
                Institutional Market Bias & Secular Demand Intelligence
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-zinc-400">
                Enter any US or Indian NSE ticker—or press{" "}
                <kbd className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300">
                  ⌘K
                </kbd>
                —to evaluate Buy-Side vs. Sell-Side bias, balance-sheet health,
                live Google News polarity, and a 0–100 Future-Proof Demand
                rating.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {QUICK_TICKERS.map((item) => (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => runAnalysis(item.ticker, false)}
                    className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/40 hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-zinc-900/60 dark:hover:border-emerald-500/40 dark:hover:bg-zinc-900"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#0F172A] group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-400">
                          {item.ticker}
                        </span>
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {item.exchange}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                        {item.label}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-slate-400 transition group-hover:text-emerald-600 dark:text-zinc-500 dark:group-hover:text-emerald-400">
                      <LineChart className="h-4 w-4" />
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Educational Disclaimer Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 dark:border-white/10 dark:bg-[#09090B]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-zinc-500">
          <div className="flex items-start gap-2 sm:items-center">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 sm:mt-0 dark:text-zinc-500" />
            <span>
              <strong className="font-semibold text-slate-700 dark:text-zinc-300">
                Educational Disclaimer:
              </strong>{" "}
              EquityPulse AI is an academic decision-support & NLP analytics
              tool. Outputs do not constitute financial, investment, or trading
              advice.
            </span>
          </div>
          <span className="font-mono text-[11px]">
            Yahoo Finance • Google News RSS • Gemini AI
          </span>
        </div>
      </footer>
    </div>
  );
}
