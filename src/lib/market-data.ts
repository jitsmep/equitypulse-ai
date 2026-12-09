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
    super(`Could not retrieve market data for ticker "${ticker}". Please verify the symbol (e.g., AAPL, NVDA, RELIANCE.NS, TCS.NS).`);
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
    .replace(/\b(Limited|Ltd\.?|Inc\.?|Incorporated|Corporation|Corp\.?|PLC|N\.V\.|S\.A\.|Co\.?)\b/gi, "")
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

  const missingFields: string[] = [];
  if (peRatio === null) missingFields.push("Trailing P/E");
  if (forwardPe === null) missingFields.push("Forward P/E");
  if (roe === null) missingFields.push("ROE");
  if (debtToEquity === null) missingFields.push("Debt-to-Equity");
  if (revenueGrowth === null) missingFields.push("Revenue Growth");
  if (operatingMargin === null) missingFields.push("Operating Margin");
  if (freeCashFlow === null) missingFields.push("Free Cash Flow");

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
    sector: assetProfile?.sector ?? null,
    industry: assetProfile?.industry ?? null,
    businessSummary: assetProfile?.longBusinessSummary ?? null,
    peRatio,
    forwardPe,
    roe,
    debtToEquity,
    revenueGrowth,
    operatingMargin,
    freeCashFlow,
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

export async function fetchGoogleNewsHeadlines(
  companyName: string,
  ticker: string
): Promise<HeadlineItem[]> {
  const searchName = cleanCompanyNameForSearch(companyName);
  const queries = [
    `${searchName} stock OR sector`,
    `${ticker.replace(/\.(NS|BO)$/i, "")} stock`,
  ];

  for (const query of queries) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
      query
    )}&hl=en-IN&gl=IN&ceid=IN:en`;

    try {
      const feed = await rssParser.parseURL(url);
      const items = (feed.items ?? []).slice(0, 12);
      if (items.length === 0) {
        continue;
      }

      return items.map((item) => {
        const { title, source } = parseHeadlineTitleAndSource(
          item.title ?? "Untitled Market Update",
          item.source
        );
        return {
          title,
          source,
          pubDate: item.isoDate || item.pubDate || new Date().toISOString(),
          link: item.link || "https://news.google.com",
          snippet: item.contentSnippet?.slice(0, 220),
        };
      });
    } catch {
      // Try next fallback query
    }
  }

  return [];
}
