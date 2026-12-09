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
  { badgeClass: string; borderAccent: string }
> = {
  BULLISH: {
    badgeClass:
      "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
    borderAccent: "border-l-emerald-500",
  },
  BEARISH: {
    badgeClass: "border-rose-500/35 bg-rose-500/15 text-rose-300",
    borderAccent: "border-l-rose-500",
  },
  NEUTRAL: {
    badgeClass: "border-slate-700 bg-slate-800/80 text-slate-300",
    borderAccent: "border-l-slate-600",
  },
};

function formatPubDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-slate-800 p-2 text-sky-400">
            <Newspaper className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Live Google News Sentiment Feed
            </h2>
            <p className="text-xs text-slate-400">
              Headline polarity & 1-line impact attribution ({headlines.length}{" "}
              articles analyzed)
            </p>
          </div>
        </div>

        {/* Sentiment Summary & Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`mr-1 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
              sentimentScore > 10
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : sentimentScore < -10
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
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
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-slate-700 text-white"
                  : "bg-slate-800/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredHeadlines.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          No headlines match the selected polarity filter.
        </div>
      ) : (
        <div className="mt-4 max-h-[460px] space-y-3 overflow-y-auto pr-1">
          {filteredHeadlines.map((item, idx) => {
            const style = POLARITY_STYLES[item.sentiment];
            return (
              <article
                key={`${item.link}-${idx}`}
                className={`rounded-xl border border-slate-800/80 border-l-4 ${style.borderAccent} bg-slate-950/60 p-4 transition hover:border-slate-700`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex-1 text-sm font-medium leading-snug text-slate-100 hover:text-sky-300"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="ml-1.5 inline h-3.5 w-3.5 text-slate-500 transition group-hover:text-sky-400" />
                  </a>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${style.badgeClass}`}
                  >
                    {item.sentiment}
                  </span>
                </div>

                <p className="mt-2 text-xs text-slate-300">
                  {item.impactReason}
                </p>

                <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="font-medium text-slate-400">
                    {item.source}
                  </span>
                  <span>•</span>
                  <span>{formatPubDate(item.pubDate)}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
