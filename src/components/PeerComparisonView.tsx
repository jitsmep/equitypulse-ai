"use client";

import { useCallback, useState, useSyncExternalStore, FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  GitCompareArrows,
  Moon,
  Sun,
  Trophy,
} from "lucide-react";
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { EquityAnalysisResult, MarketBias } from "@/types/analysis";

const PRESET_PAIRS = [
  { a: "TCS.NS", b: "INFY.NS", label: "TCS.NS vs INFY.NS" },
  { a: "RELIANCE.NS", b: "HDFCBANK.NS", label: "RELIANCE.NS vs HDFCBANK.NS" },
  { a: "NVDA", b: "MSFT", label: "NVDA vs MSFT" },
];

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function subscribeTheme(callback: () => void) {
  window.addEventListener("equitypulse-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("equitypulse-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getIsDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function biasBadgeClass(bias: MarketBias): string {
  if (bias === "BUY_SIDE") {
    return "border-emerald-600/25 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300";
  }
  if (bias === "SELL_SIDE") {
    return "border-red-600/25 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300";
  }
  return "border-amber-600/25 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300";
}

function compositeTotal(d: EquityAnalysisResult): number {
  const normSent = (d.sentimentScore + 100) / 2;
  return Math.round(
    0.4 * d.fundamentalScore + 0.35 * d.futureProofScore + 0.25 * normSent
  );
}

export function PeerComparisonView() {
  const mounted = useIsClient();
  const isDark = useSyncExternalStore(subscribeTheme, getIsDark, () => false);

  const [tickerA, setTickerA] = useState("NVDA");
  const [tickerB, setTickerB] = useState("MSFT");
  const [dataA, setDataA] = useState<EquityAnalysisResult | null>(null);
  const [dataB, setDataB] = useState<EquityAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    if (next === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
    try {
      localStorage.setItem("equitypulse-theme", next);
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event("equitypulse-theme-change"));
  };

  const runComparison = useCallback(async (symA: string, symB: string) => {
    const cleanA = symA.trim().toUpperCase();
    const cleanB = symB.trim().toUpperCase();
    if (!cleanA || !cleanB) return;

    setTickerA(cleanA);
    setTickerB(cleanB);
    setLoading(true);
    setError(null);

    try {
      const [resA, resB] = await Promise.all([
        fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker: cleanA }),
        }),
        fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker: cleanB }),
        }),
      ]);

      const [jsonA, jsonB] = (await Promise.all([
        resA.json(),
        resB.json(),
      ])) as [
        EquityAnalysisResult & { error?: string },
        EquityAnalysisResult & { error?: string },
      ];

      if (!resA.ok) throw new Error(jsonA.error || `Failed to load ${cleanA}`);
      if (!resB.ok) throw new Error(jsonB.error || `Failed to load ${cleanB}`);

      setDataA(jsonA);
      setDataB(jsonB);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to compare peer tickers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runComparison(tickerA, tickerB);
  };

  const radarData =
    dataA && dataB
      ? [
          {
            axis: "Fundamental Health",
            [dataA.ticker]: dataA.fundamentalScore,
            [dataB.ticker]: dataB.fundamentalScore,
          },
          {
            axis: "News Sentiment",
            [dataA.ticker]: Math.round((dataA.sentimentScore + 100) / 2),
            [dataB.ticker]: Math.round((dataB.sentimentScore + 100) / 2),
          },
          {
            axis: "Secular Demand",
            [dataA.ticker]: dataA.futureProofPillars.secularDemandScore,
            [dataB.ticker]: dataB.futureProofPillars.secularDemandScore,
          },
          {
            axis: "Competitive Moat",
            [dataA.ticker]: dataA.futureProofPillars.competitiveMoatScore,
            [dataB.ticker]: dataB.futureProofPillars.competitiveMoatScore,
          },
          {
            axis: "Disruption Resilience",
            [dataA.ticker]: dataA.futureProofPillars.disruptionResilienceScore,
            [dataB.ticker]: dataB.futureProofPillars.disruptionResilienceScore,
          },
        ]
      : [];

  const winnerTicker =
    dataA && dataB
      ? compositeTotal(dataA) > compositeTotal(dataB)
        ? dataA.ticker
        : compositeTotal(dataB) > compositeTotal(dataA)
          ? dataB.ticker
          : "TIE"
      : null;

  const comparisonRows =
    dataA && dataB
      ? [
          ...dataA.kpis.map((kpiA, idx) => {
            const kpiB = dataB.kpis[idx];
            const valA = kpiA?.rawValue ?? null;
            const valB = kpiB?.rawValue ?? null;
            let leader: "A" | "B" | "TIE" = "TIE";
            if (valA !== null && valB !== null && valA !== valB) {
              if (kpiA.key === "debtToEquity" || kpiA.key === "peRatio") {
                // Lower D/E or lower positive P/E leads
                if (kpiA.key === "peRatio") {
                  if (valA > 0 && valB > 0) leader = valA < valB ? "A" : "B";
                  else if (valA > 0) leader = "A";
                  else if (valB > 0) leader = "B";
                } else {
                  leader = valA < valB ? "A" : "B";
                }
              } else {
                leader = valA > valB ? "A" : "B";
              }
            }
            return {
              label: kpiA.label,
              displayA: kpiA.formattedValue,
              displayB: kpiB?.formattedValue ?? "N/A",
              leader,
            };
          }),
          {
            label: "Secular Demand Pillar",
            displayA: `${dataA.futureProofPillars.secularDemandScore}/100`,
            displayB: `${dataB.futureProofPillars.secularDemandScore}/100`,
            leader:
              dataA.futureProofPillars.secularDemandScore >
              dataB.futureProofPillars.secularDemandScore
                ? ("A" as const)
                : dataB.futureProofPillars.secularDemandScore >
                    dataA.futureProofPillars.secularDemandScore
                  ? ("B" as const)
                  : ("TIE" as const),
          },
          {
            label: "Competitive Moat Pillar",
            displayA: `${dataA.futureProofPillars.competitiveMoatScore}/100`,
            displayB: `${dataB.futureProofPillars.competitiveMoatScore}/100`,
            leader:
              dataA.futureProofPillars.competitiveMoatScore >
              dataB.futureProofPillars.competitiveMoatScore
                ? ("A" as const)
                : dataB.futureProofPillars.competitiveMoatScore >
                    dataA.futureProofPillars.competitiveMoatScore
                  ? ("B" as const)
                  : ("TIE" as const),
          },
          {
            label: "Disruption Resilience Pillar",
            displayA: `${dataA.futureProofPillars.disruptionResilienceScore}/100`,
            displayB: `${dataB.futureProofPillars.disruptionResilienceScore}/100`,
            leader:
              dataA.futureProofPillars.disruptionResilienceScore >
              dataB.futureProofPillars.disruptionResilienceScore
                ? ("A" as const)
                : dataB.futureProofPillars.disruptionResilienceScore >
                    dataA.futureProofPillars.disruptionResilienceScore
                  ? ("B" as const)
                  : ("TIE" as const),
          },
          {
            label: "Regulatory Health Pillar",
            displayA: `${dataA.futureProofPillars.regulatoryHealthScore}/100`,
            displayB: `${dataB.futureProofPillars.regulatoryHealthScore}/100`,
            leader:
              dataA.futureProofPillars.regulatoryHealthScore >
              dataB.futureProofPillars.regulatoryHealthScore
                ? ("A" as const)
                : dataB.futureProofPillars.regulatoryHealthScore >
                    dataA.futureProofPillars.regulatoryHealthScore
                  ? ("B" as const)
                  : ("TIE" as const),
          },
        ]
      : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-[#0F172A] transition-colors duration-300 dark:bg-[#09090B] dark:text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#09090B]/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-[#0F172A] dark:border-white/10 dark:bg-[#121215] dark:text-zinc-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-display text-base font-bold">
                EquityPulse Peer Comparison
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-200"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* Dual Ticker Selector */}
        <section className="card-editorial rounded-2xl p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <GitCompareArrows className="h-4 w-4" />
                <span>Side-by-Side Equity Benchmarking</span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#0F172A] dark:text-white">
                Compare Two Equities Head-to-Head
              </h1>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-wrap items-center gap-2.5"
            >
              <input
                type="text"
                value={tickerA}
                onChange={(e) => setTickerA(e.target.value.toUpperCase())}
                placeholder="Ticker A (e.g., NVDA)"
                className="w-36 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm font-semibold text-[#0F172A] focus:border-emerald-600/50 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-white"
              />
              <span className="text-xs font-bold text-slate-400">VS</span>
              <input
                type="text"
                value={tickerB}
                onChange={(e) => setTickerB(e.target.value.toUpperCase())}
                placeholder="Ticker B (e.g., MSFT)"
                className="w-36 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm font-semibold text-[#0F172A] focus:border-emerald-600/50 focus:outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={loading || !tickerA.trim() || !tickerB.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <span>{loading ? "Comparing..." : "Compare"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-white/5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Preset Pairs:
            </span>
            {PRESET_PAIRS.map((pair) => (
              <button
                key={pair.label}
                type="button"
                disabled={loading}
                onClick={() => runComparison(pair.a, pair.b)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-slate-700 transition hover:border-emerald-600/40 hover:text-emerald-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500/40 dark:hover:text-emerald-300"
              >
                {pair.label}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50/80 p-5 text-sm text-red-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {loading && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card-editorial h-48 animate-pulse rounded-2xl p-6" />
            <div className="card-editorial h-48 animate-pulse rounded-2xl p-6" />
          </div>
        )}

        {!loading && dataA && dataB && (
          <div className="space-y-6 animate-fade-up">
            {/* 1. Head-to-Head Verdict Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              {[dataA, dataB].map((item) => {
                const isWinner = winnerTicker === item.ticker;
                return (
                  <div
                    key={item.ticker}
                    className={`card-editorial relative rounded-2xl p-6 ${
                      isWinner
                        ? "ring-2 ring-emerald-600/40 dark:ring-emerald-500/40"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold dark:bg-zinc-800">
                            {item.ticker}
                          </span>
                          <span className="text-xs text-slate-400">
                            {item.sectorBenchmarkLabel}
                          </span>
                        </div>
                        <h2 className="mt-1.5 font-display text-xl font-bold text-[#0F172A] dark:text-white">
                          {item.companyName}
                        </h2>
                      </div>

                      {isWinner && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white dark:bg-emerald-500 dark:text-zinc-950">
                          <Trophy className="h-3 w-3" />
                          Composite Leader
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${biasBadgeClass(
                          item.marketBias
                        )}`}
                      >
                        {item.marketBias.replace("_", " ")} ({item.biasConfidence}
                        %)
                      </span>
                      <span className="font-mono text-sm font-bold tabular-nums">
                        Future-Proof: {item.futureProofScore}/100
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-500 dark:text-zinc-400">
                        Fundamental: {item.fundamentalScore}/100
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Recharts 5-Axis Multi-Dimension Radar Chart */}
            <section className="card-editorial rounded-2xl p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    5-Axis Institutional Comparison Radar
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Overlaying Fundamental Health, News Sentiment, Secular
                    Demand, Competitive Moat & Disruption Resilience
                  </p>
                </div>
              </div>

              <div className="h-80 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid
                        stroke={isDark ? "#27272a" : "#e2e8f0"}
                      />
                      <PolarAngleAxis
                        dataKey="axis"
                        tick={{
                          fill: isDark ? "#d4d4d8" : "#334155",
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 100]}
                        tick={{
                          fill: isDark ? "#71717a" : "#94a3b8",
                          fontSize: 10,
                        }}
                      />
                      <Radar
                        name={dataA.ticker}
                        dataKey={dataA.ticker}
                        stroke="#059669"
                        fill="#059669"
                        fillOpacity={0.28}
                        isAnimationActive={false}
                      />
                      <Radar
                        name={dataB.ticker}
                        dataKey={dataB.ticker}
                        stroke="#0284c7"
                        fill="#0284c7"
                        fillOpacity={0.25}
                        isAnimationActive={false}
                      />
                      <Legend />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? "#18181b" : "#ffffff",
                          borderColor: isDark ? "#27272a" : "#e5e7eb",
                          borderRadius: "10px",
                          color: isDark ? "#f4f4f5" : "#0f172a",
                          fontSize: "12px",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full animate-pulse rounded-xl bg-slate-100 dark:bg-zinc-800" />
                )}
              </div>
            </section>

            {/* 3. Metric-by-Metric Comparison Table */}
            <section className="card-editorial overflow-hidden rounded-2xl">
              <div className="border-b border-slate-200 px-6 py-4 dark:border-white/10">
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                  Metric-by-Metric Breakdown
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  All 6 Fundamental KPIs and 4 Future-Proof Pillars (leader
                  highlighted in green)
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-zinc-900/70 dark:text-zinc-400">
                    <tr>
                      <th className="px-6 py-3">Metric</th>
                      <th className="px-6 py-3 font-mono">{dataA.ticker}</th>
                      <th className="px-6 py-3 font-mono">{dataB.ticker}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {comparisonRows.map((row) => (
                      <tr key={row.label}>
                        <td className="px-6 py-3 font-medium text-slate-700 dark:text-zinc-300">
                          {row.label}
                        </td>
                        <td
                          className={`px-6 py-3 font-mono tabular-nums ${
                            row.leader === "A"
                              ? "bg-emerald-50/70 font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                              : "text-slate-600 dark:text-zinc-400"
                          }`}
                        >
                          {row.displayA}
                        </td>
                        <td
                          className={`px-6 py-3 font-mono tabular-nums ${
                            row.leader === "B"
                              ? "bg-emerald-50/70 font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                              : "text-slate-600 dark:text-zinc-400"
                          }`}
                        >
                          {row.displayB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
