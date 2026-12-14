"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  FormEvent,
} from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bookmark,
  GitCompareArrows,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { WatchlistEntry } from "@/types/analysis";

export interface TickerSuggestion {
  ticker: string;
  name: string;
  market: string;
}

export const SUGGESTED_TICKERS: TickerSuggestion[] = [
  { ticker: "NVDA", name: "NVIDIA Corporation", market: "NASDAQ" },
  { ticker: "MSFT", name: "Microsoft Corporation", market: "NASDAQ" },
  { ticker: "AAPL", name: "Apple Inc.", market: "NASDAQ" },
  { ticker: "TSLA", name: "Tesla, Inc.", market: "NASDAQ" },
  { ticker: "TCS.NS", name: "Tata Consultancy Services", market: "NSE" },
  { ticker: "RELIANCE.NS", name: "Reliance Industries", market: "NSE" },
  { ticker: "HDFCBANK.NS", name: "HDFC Bank Limited", market: "NSE" },
  { ticker: "INFY.NS", name: "Infosys Limited", market: "NSE" },
];

function subscribeTheme(callback: () => void) {
  window.addEventListener("equitypulse-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("equitypulse-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getThemeSnapshot(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

interface TopNavbarProps {
  query: string;
  loading: boolean;
  watchlist: WatchlistEntry[];
  onQueryChange: (val: string) => void;
  onSelectTicker: (ticker: string) => void;
  onOpenWatchlist: () => void;
  onResetHome: () => void;
}

export function TopNavbar({
  query,
  loading,
  watchlist,
  onQueryChange,
  onSelectTicker,
  onOpenWatchlist,
  onResetHome,
}: TopNavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("equitypulse-theme", next);
    } catch {
      // Ignore storage failures
    }
    window.dispatchEvent(new Event("equitypulse-theme-change"));
  };

  // Cmd/Ctrl + K shortcut to focus command search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      } else if (e.key === "Escape") {
        setDropdownOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredSuggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const watchlistAsSuggestions: TickerSuggestion[] = watchlist.map((w) => ({
      ticker: w.ticker,
      name: w.companyName,
      market: w.ticker.endsWith(".NS") ? "NSE • Saved" : "Saved",
    }));

    const merged = [...watchlistAsSuggestions];
    for (const item of SUGGESTED_TICKERS) {
      if (!merged.some((m) => m.ticker === item.ticker)) {
        merged.push(item);
      }
    }

    if (!trimmed) return merged.slice(0, 6);

    return merged
      .filter(
        (item) =>
          item.ticker.toLowerCase().includes(trimmed) ||
          item.name.toLowerCase().includes(trimmed)
      )
      .slice(0, 6);
  }, [query, watchlist]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setDropdownOpen(false);
    inputRef.current?.blur();
    onSelectTicker(query.trim().toUpperCase());
  };

  const handlePickSuggestion = (ticker: string) => {
    setDropdownOpen(false);
    inputRef.current?.blur();
    onSelectTicker(ticker);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={onResetHome}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-600/20 bg-emerald-600/10 text-emerald-700 transition group-hover:scale-105 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-base font-bold text-[#0F172A] dark:text-zinc-100">
                EquityPulse
              </span>
              <span className="rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white dark:bg-emerald-500/20 dark:text-emerald-300">
                AI
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block dark:text-zinc-400">
              Institutional Bias & Demand Intelligence
            </p>
          </div>
        </button>

        {/* Centered Pill Command Search Bar */}
        <div
          ref={containerRef}
          className="relative order-3 w-full md:order-2 md:max-w-md lg:max-w-lg"
        >
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400 dark:text-zinc-500" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                onQueryChange(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search ticker (NVDA, TCS.NS, RELIANCE.NS)..."
              aria-label="Search stock ticker"
              className="w-full rounded-full border border-slate-200 bg-slate-50/90 py-2 pl-10 pr-24 font-mono text-xs text-[#0F172A] shadow-xs transition placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-600/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-600/10 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-emerald-500/50 dark:focus:bg-zinc-900 dark:focus:ring-emerald-500/10 sm:text-sm"
            />

            <div className="absolute right-1.5 flex items-center gap-1.5">
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange("")}
                  aria-label="Clear search"
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              <kbd className="hidden rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline-block dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-400">
                ⌘K
              </kbd>

              <button
                type="submit"
                disabled={loading || !query.trim()}
                aria-label="Analyze ticker"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#0F172A] text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Instant Suggestions Dropdown */}
          {dropdownOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-[#121215]/95">
              <div className="border-b border-slate-100 px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:border-white/5 dark:text-zinc-500">
                Suggested Equities (US & NSE)
              </div>

              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-white/5">
                {query.trim() &&
                  !filteredSuggestions.some(
                    (s) => s.ticker === query.trim().toUpperCase()
                  ) && (
                    <button
                      type="button"
                      onClick={() =>
                        handlePickSuggestion(query.trim().toUpperCase())
                      }
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-emerald-50/70 dark:hover:bg-emerald-500/10"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-emerald-600/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                          {query.trim().toUpperCase()}
                        </span>
                        <span className="text-xs text-slate-600 dark:text-zinc-300">
                          Run live fundamental & sentiment analysis
                        </span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    </button>
                  )}

                {filteredSuggestions.map((item) => (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => handlePickSuggestion(item.ticker)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="min-w-[96px] font-mono text-xs font-semibold text-[#0F172A] dark:text-zinc-100">
                        {item.ticker}
                      </span>
                      <span className="truncate text-xs text-slate-500 dark:text-zinc-400">
                        {item.name}
                      </span>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-400">
                      {item.market}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Controls: Compare Peers + Watchlist Drawer Trigger + Light/Dark Toggle */}
        <div className="order-2 flex items-center gap-2 md:order-3">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-emerald-600/40 hover:bg-emerald-50/50 hover:text-emerald-700 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-200 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300"
          >
            <GitCompareArrows className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Compare Peers</span>
          </Link>

          <button
            type="button"
            onClick={onOpenWatchlist}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-zinc-800/80"
          >
            <Bookmark className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Watchlist</span>
            {watchlist.length > 0 && (
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                {watchlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark"
                ? "Switch to Editorial Ivory (Light)"
                : "Switch to Obsidian (Dark)"
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-200 dark:hover:border-white/20 dark:hover:bg-zinc-800/80"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
