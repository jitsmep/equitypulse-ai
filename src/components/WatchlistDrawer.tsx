"use client";

import { ArrowUpRight, Bookmark, Trash2, X } from "lucide-react";
import type { WatchlistEntry } from "@/types/analysis";

interface WatchlistDrawerProps {
  open: boolean;
  items: WatchlistEntry[];
  activeTicker: string | null;
  onClose: () => void;
  onSelectTicker: (ticker: string) => void;
  onRemoveTicker: (ticker: string) => void;
}

export function WatchlistDrawer({
  open,
  items,
  activeTicker,
  onClose,
  onSelectTicker,
  onRemoveTicker,
}: WatchlistDrawerProps) {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-xs transition-opacity dark:bg-black/65"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#121215]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-zinc-100">
              Saved Watchlist
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
              {items.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close watchlist drawer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="mt-12 rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-white/10">
              <Bookmark className="mx-auto h-6 w-6 text-slate-300 dark:text-zinc-600" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-zinc-300">
                No tickers saved yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
                Analyze any US or NSE stock and click Watchlist to pin it here
                for quick tracking.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => {
                const isActive = activeTicker === item.ticker;
                return (
                  <div
                    key={item.ticker}
                    className={`flex items-center justify-between rounded-xl border p-3.5 transition ${
                      isActive
                        ? "border-emerald-600/40 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/10"
                        : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-zinc-900/50 dark:hover:border-white/20"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTicker(item.ticker);
                        onClose();
                      }}
                      className="flex flex-1 flex-col text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#0F172A] dark:text-zinc-100">
                          {item.ticker}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                      </div>
                      <span className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-zinc-400">
                        {item.companyName}
                      </span>
                      {item.sector && (
                        <span className="mt-1.5 inline-block w-fit rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {item.sector}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveTicker(item.ticker)}
                      aria-label={`Remove ${item.ticker} from watchlist`}
                      className="ml-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
