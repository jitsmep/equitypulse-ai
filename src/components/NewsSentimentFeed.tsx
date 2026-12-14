"use client";

import { useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import type { HeadlinePolarity, HeadlineSentiment } from "@/types/analysis";

interface NewsSentimentFeedProps {
  headlines: HeadlineSentiment[];
  sentimentScore: number;
}

const POLARITY_STYLES: Record<
  HeadlinePolarity,
  { badgeClass: string; hoverBorder: string }
> = {
  BULLISH: {
    badgeClass:
      "border-emerald-600/25 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    hoverBorder:
      "hover:border-emerald-600/35 dark:hover:border-emerald-500/40",
  },
  BEARISH: {
    badgeClass:
      "border-red-600/25 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    hoverBorder: "hover:border-red-600/35 dark:hover:border-rose-500/40",
  },
  NEUTRAL: {
    badgeClass:
      "border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300",
    hoverBorder: "hover:border-slate-300 dark:hover:border-white/20",
  },
};

function formatRelativeTime(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  const diffMs = Date.now() - parsed.getTime();
  if (diffMs < 0) {
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }

  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function NewsSentimentFeed({
  headlines,
  sentimentScore,
}: NewsSentimentFeedProps) {
  const [filter, setFilter] = useState<"ALL" | HeadlinePolarity>("ALL");

  const bullishCount = headlines.filter((h) => h.sentiment === "BULLISH").length;
  const bearishCount = headlines.filter((h) => h.sentiment === "BEARISH").length;
  const neutralCount = headlines.filter((h) => h.sentiment === "NEUTRAL").length;

  const filteredHeadlines =
    filter === "ALL"
      ? headlines
      : headlines.filter((h) => h.sentiment === filter);

  return (
    <section
      className="animate-fade-up space-y-4"
      style={{ animationDelay: "250ms" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-white p-2 text-[#0F172A] shadow-2xs dark:border-white/10 dark:bg-[#121215] dark:text-zinc-200">
            <Newspaper className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-zinc-100">
              Curated News Sentiment Feed
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Live Google News polarity & impact attribution ({headlines.length}{" "}
              headlines)
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5">
          <span
            className={`mr-1 rounded-full border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
              sentimentScore > 10
                ? "border-emerald-600/25 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                : sentimentScore < -10
                  ? "border-red-600/25 bg-red-50 text-red-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                  : "border-amber-600/25 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
            }`}
          >
            Net: {sentimentScore > 0 ? "+" : ""}
            {sentimentScore}
          </span>

          {(
            [
              { id: "ALL", label: `All (${headlines.length})` },
              { id: "BULLISH", label: `Bullish (${bullishCount})` },
              { id: "NEUTRAL", label: `Neutral (${neutralCount})` },
              { id: "BEARISH", label: `Bearish (${bearishCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-[#0F172A] text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-[#121215] dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredHeadlines.length === 0 ? (
        <div className="card-editorial rounded-2xl py-12 text-center text-sm text-slate-500 dark:text-zinc-400">
          No headlines match the selected polarity filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredHeadlines.map((item, idx) => {
            const style = POLARITY_STYLES[item.sentiment];
            return (
              <article
                key={`${item.link}-${idx}`}
                className={`card-editorial flex flex-col justify-between rounded-2xl p-4.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${style.hoverBorder} ${
                  idx >= 6 ? "print:hidden" : ""
                }`}
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {item.source}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(item.pubDate)}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${style.badgeClass}`}
                    >
                      {item.sentiment}
                    </span>
                  </div>

                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block text-sm font-semibold leading-snug text-[#0F172A] transition hover:text-emerald-700 dark:text-zinc-100 dark:hover:text-emerald-400"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="ml-1.5 inline h-3.5 w-3.5 text-slate-400 transition group-hover:text-emerald-600 dark:text-zinc-500 dark:group-hover:text-emerald-400" />
                  </a>
                </div>

                <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600 dark:border-white/5 dark:text-zinc-400">
                  {item.impactReason}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
