import YahooFinance from "yahoo-finance2";
import Parser from "rss-parser";
import type { HeadlineItem, NormalizedFundamentals } from "@/types/analysis";

const yahooFinance = new YahooFinance();

type RssCustomItem = {
  source?: string | { _?: string; $?: { url?: string } };
};

const rssParser = new Parser<Record<string, unknown>, RssCustomItem>({
  timeout: 10000,
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  },
  customFields: {
    item: ["source"],
  },
});

export class TickerNotFoundError extends Error {
  constructor(ticker: string) {
    super(
      `Could not retrieve market data for ticker "${ticker}". Please verify the symbol (e.g., AAPL, NVDA, RELIANCE.NS, TCS.NS).`
    );
    this.name = "TickerNotFoundError";
  }
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

function cleanCompanyNameForSearch(name: string): string {
  const stripped = name
    .replace(
      /\b(Limited|Ltd\.?|Inc\.?|Incorporated|Corporation|Corp\.?|PLC|N\.V\.|S\.A\.|Co\.?)\b/gi,
      ""
    )
    .replace(/[,]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped.length >= 2 ? stripped : name;
}

export async function fetchNormalizedFundamentals(
  rawTicker: string
): Promise<NormalizedFundamentals> {
  const ticker = rawTicker.trim().toUpperCase();

  const [quoteSettled, summarySettled] = await Promise.allSettled([
    yahooFinance.quote(ticker),
    yahooFinance.quoteSummary(ticker, {
      modules: [
        "assetProfile",
        "summaryProfile",
        "financialData",
        "defaultKeyStatistics",
        "summaryDetail",
        "price",
      ],
    }),
  ]);

  const quote = quoteSettled.status === "fulfilled" ? quoteSettled.value : null;
  const summary =
    summarySettled.status === "fulfilled" ? summarySettled.value : null;

  if (!quote && !summary) {
    throw new TickerNotFoundError(ticker);
  }

  const priceObj = summary?.price;
  const assetProfile = summary?.assetProfile;
  const summaryProfile = summary?.summaryProfile;
  const financialData = summary?.financialData;
  const keyStats = summary?.defaultKeyStatistics;
  const summaryDetail = summary?.summaryDetail;

  const companyName =
    quote?.longName ||
    quote?.shortName ||
    priceObj?.longName ||
    priceObj?.shortName ||
    ticker;

  const currentPrice =
    toFiniteNumber(quote?.regularMarketPrice) ??
    toFiniteNumber(financialData?.currentPrice) ??
    toFiniteNumber(priceObj?.regularMarketPrice);

  if (currentPrice === null && !quote?.symbol && !priceObj?.symbol) {
    throw new TickerNotFoundError(ticker);
  }

  const peRatio =
    toFiniteNumber(quote?.trailingPE) ??
    toFiniteNumber(summaryDetail?.trailingPE);

  const forwardPe =
    toFiniteNumber(quote?.forwardPE) ??
    toFiniteNumber(summaryDetail?.forwardPE) ??
    toFiniteNumber(keyStats?.forwardPE);

  const roe = toFiniteNumber(financialData?.returnOnEquity);

  // Yahoo Finance financialData.debtToEquity is reported as a percentage (e.g. 145.2 = 1.452x).
  const rawDebtToEquity = toFiniteNumber(financialData?.debtToEquity);
  const debtToEquity =
    rawDebtToEquity !== null ? Number((rawDebtToEquity / 100).toFixed(3)) : null;

  const revenueGrowth = toFiniteNumber(financialData?.revenueGrowth);
  const operatingMargin = toFiniteNumber(financialData?.operatingMargins);
  const freeCashFlow = toFiniteNumber(financialData?.freeCashflow);
  const profitMargin =
    toFiniteNumber(financialData?.profitMargins) ??
    toFiniteNumber(keyStats?.profitMargins);
  const priceToBook = toFiniteNumber(keyStats?.priceToBook);

  const missingFields: string[] = [];
  if (peRatio === null) missingFields.push("Trailing P/E");
  if (roe === null) missingFields.push("ROE");
  if (debtToEquity === null) missingFields.push("Debt-to-Equity");
  if (revenueGrowth === null) missingFields.push("Revenue Growth");
  if (operatingMargin === null) missingFields.push("Operating Margin");
  if (freeCashFlow === null) missingFields.push("Free Cash Flow");

  const sector = assetProfile?.sector ?? summaryProfile?.sector ?? null;
  const industry = assetProfile?.industry ?? summaryProfile?.industry ?? null;
  const businessSummary =
    assetProfile?.longBusinessSummary ??
    summaryProfile?.longBusinessSummary ??
    null;

  return {
    ticker,
    companyName,
    exchange:
      quote?.fullExchangeName ||
      quote?.exchange ||
      priceObj?.exchangeName ||
      null,
    currency:
      quote?.currency ||
      priceObj?.currency ||
      financialData?.financialCurrency ||
      "USD",
    currentPrice,
    priceChangePercent:
      toFiniteNumber(quote?.regularMarketChangePercent) ??
      toFiniteNumber(priceObj?.regularMarketChangePercent),
    marketCap:
      toFiniteNumber(quote?.marketCap) ??
      toFiniteNumber(summaryDetail?.marketCap) ??
      toFiniteNumber(priceObj?.marketCap),
    sector,
    industry,
    businessSummary,
    peRatio,
    forwardPe,
    roe,
    debtToEquity,
    revenueGrowth,
    operatingMargin,
    freeCashFlow,
    profitMargin,
    priceToBook,
    fiftyTwoWeekHigh:
      toFiniteNumber(quote?.fiftyTwoWeekHigh) ??
      toFiniteNumber(summaryDetail?.fiftyTwoWeekHigh),
    fiftyTwoWeekLow:
      toFiniteNumber(quote?.fiftyTwoWeekLow) ??
      toFiniteNumber(summaryDetail?.fiftyTwoWeekLow),
    analystTargetPrice: toFiniteNumber(financialData?.targetMeanPrice),
    recommendationKey: financialData?.recommendationKey ?? null,
    missingFields,
  };
}

function parseHeadlineTitleAndSource(
  rawTitle: string,
  rawSource?: string | { _?: string }
): { title: string; source: string } {
  let explicitSource = "";
  if (typeof rawSource === "string") {
    explicitSource = rawSource.trim();
  } else if (rawSource && typeof rawSource._ === "string") {
    explicitSource = rawSource._.trim();
  }

  const lastDashIdx = rawTitle.lastIndexOf(" - ");
  if (lastDashIdx > 0) {
    const cleanTitle = rawTitle.slice(0, lastDashIdx).trim();
    const inferredSource = rawTitle.slice(lastDashIdx + 3).trim();
    return {
      title: cleanTitle || rawTitle,
      source: explicitSource || inferredSource || "Google News",
    };
  }

  return {
    title: rawTitle.trim(),
    source: explicitSource || "Google News",
  };
}

const SPAM_PATTERNS = [
  /stocks to buy/i,
  /penny stocks/i,
  /multibagger/i,
  /top \d+ stocks/i,
  /best stocks to/i,
  /stocks to watch/i,
  /stocks in focus/i,
  /stock picks for/i,
];

function isListicleSpam(title: string): boolean {
  return SPAM_PATTERNS.some((pattern) => pattern.test(title));
}

function tokenizeTitle(title: string): Set<string> {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return new Set(words);
}

function isNearDuplicateTitle(
  candidateTokens: Set<string>,
  existingTokenSets: Set<string>[]
): boolean {
  if (candidateTokens.size === 0) return false;
  for (const existing of existingTokenSets) {
    let intersection = 0;
    for (const token of candidateTokens) {
      if (existing.has(token)) intersection += 1;
    }
    const union = candidateTokens.size + existing.size - intersection;
    if (union > 0 && intersection / union >= 0.72) {
      return true;
    }
  }
  return false;
}

function computeAgeAndWeight(pubDateStr: string): {
  ageHours: number;
  recencyWeight: number;
} {
  const parsed = new Date(pubDateStr);
  if (Number.isNaN(parsed.getTime())) {
    return { ageHours: 168, recencyWeight: 1 };
  }
  const ageHours = Math.max(
    1,
    Math.round((Date.now() - parsed.getTime()) / (1000 * 60 * 60))
  );
  // Last 7 days (168 hours) carry 2x sentiment weight
  const recencyWeight = ageHours <= 168 ? 2 : 1;
  return { ageHours, recencyWeight };
}

async function fetchRssQuery(
  query: string,
  queryCategory: "COMPANY" | "SECTOR"
): Promise<HeadlineItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
    query
  )}&hl=en-IN&gl=IN&ceid=IN:en`;

  try {
    const feed = await rssParser.parseURL(url);
    return (feed.items ?? []).slice(0, 14).map((item) => {
      const { title, source } = parseHeadlineTitleAndSource(
        item.title ?? "Untitled Market Update",
        item.source
      );
      const pubDate = item.isoDate || item.pubDate || new Date().toISOString();
      const { ageHours, recencyWeight } = computeAgeAndWeight(pubDate);

      return {
        title,
        source,
        pubDate,
        link: item.link || "https://news.google.com",
        snippet: item.contentSnippet?.slice(0, 220),
        ageHours,
        recencyWeight,
        queryCategory,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchGoogleNewsHeadlines(
  companyName: string,
  ticker: string,
  sector?: string | null,
  industry?: string | null
): Promise<HeadlineItem[]> {
  const searchName = cleanCompanyNameForSearch(companyName);
  const cleanTicker = ticker.replace(/\.(NS|BO)$/i, "");
  const isIndian = /\.(NS|BO)$/i.test(ticker);
  const region = isIndian ? "India" : "global";

  const companyQuery = `"${searchName}" OR "${cleanTicker}" (earnings OR revenue OR profit OR expansion OR regulatory OR lawsuit)`;
  const sectorAnchor = industry || sector || searchName;
  const industryQuery = `"${sectorAnchor}" (demand OR growth OR disruption OR AI OR regulation) ${region}`;

  const [companySettled, industrySettled] = await Promise.allSettled([
    fetchRssQuery(companyQuery, "COMPANY"),
    fetchRssQuery(industryQuery, "SECTOR"),
  ]);

  const companyItems =
    companySettled.status === "fulfilled" ? companySettled.value : [];
  const sectorItems =
    industrySettled.status === "fulfilled" ? industrySettled.value : [];

  // Fallback simple query if both targeted queries returned empty
  let combined = [...companyItems, ...sectorItems];
  if (combined.length === 0) {
    combined = await fetchRssQuery(`${searchName} stock`, "COMPANY");
  }

  // Deduplicate, filter listicle spam, and prioritize recency + company-specific items
  const accepted: HeadlineItem[] = [];
  const seenTokenSets: Set<string>[] = [];

  const sorted = combined.sort((a, b) => {
    if (a.queryCategory !== b.queryCategory) {
      return a.queryCategory === "COMPANY" ? -1 : 1;
    }
    return a.ageHours - b.ageHours;
  });

  for (const item of sorted) {
    if (isListicleSpam(item.title)) continue;
    const tokens = tokenizeTitle(item.title);
    if (isNearDuplicateTitle(tokens, seenTokenSets)) continue;
    seenTokenSets.push(tokens);
    accepted.push(item);
    if (accepted.length >= 15) break;
  }

  return accepted;
}
