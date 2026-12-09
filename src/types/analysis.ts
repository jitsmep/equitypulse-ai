export type MarketBias = "BUY_SIDE" | "SELL_SIDE" | "NEUTRAL";

export type FutureProofVerdict =
  | "HIGHLY_FUTURE_PROOF"
  | "MODERATE_ADAPTATION_NEEDED"
  | "HIGH_DISRUPTION_RISK";

export type HeadlinePolarity = "BULLISH" | "BEARISH" | "NEUTRAL";

export type MetricHealthStatus = "HEALTHY" | "MODERATE" | "WEAK" | "UNAVAILABLE";

export interface HeadlineItem {
  title: string;
  source: string;
  pubDate: string;
  link: string;
  snippet?: string;
}

export interface HeadlineSentiment {
  title: string;
  source: string;
  pubDate: string;
  link: string;
  sentiment: HeadlinePolarity;
  impactReason: string;
}

export interface NormalizedFundamentals {
  ticker: string;
  companyName: string;
  exchange: string | null;
  currency: string | null;
  currentPrice: number | null;
  priceChangePercent: number | null;
  marketCap: number | null;
  sector: string | null;
  industry: string | null;
  businessSummary: string | null;
  peRatio: number | null;
  forwardPe: number | null;
  roe: number | null; // Decimal, e.g., 0.25 = 25%
  debtToEquity: number | null; // Ratio, e.g., 0.45 = 0.45x (normalized from Yahoo's % if needed)
  revenueGrowth: number | null; // Decimal, e.g., 0.18 = 18%
  operatingMargin: number | null; // Decimal, e.g., 0.30 = 30%
  freeCashFlow: number | null; // Absolute currency amount
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  analystTargetPrice: number | null;
  recommendationKey: string | null;
  missingFields: string[];
}

export interface FundamentalKpiEvaluation {
  key:
    | "revenueGrowth"
    | "roe"
    | "debtToEquity"
    | "operatingMargin"
    | "peRatio"
    | "freeCashFlow";
  label: string;
  formattedValue: string;
  rawValue: number | null;
  status: MetricHealthStatus;
  benchmarkNote: string;
}

export interface AiAnalysisOutput {
  marketBias: MarketBias;
  biasConfidence: number;
  fundamentalScore: number;
  sentimentScore: number;
  futureProofScore: number;
  futureProofVerdict: FutureProofVerdict;
  headlineSentiments: HeadlineSentiment[];
  executiveSummary: string;
  tailwinds: string[];
  risks: string[];
}

export interface EquityAnalysisResult extends AiAnalysisOutput {
  ticker: string;
  companyName: string;
  exchange: string | null;
  currency: string | null;
  currentPrice: number | null;
  priceChangePercent: number | null;
  marketCap: number | null;
  sector: string | null;
  industry: string | null;
  peRatio: number | null;
  forwardPe: number | null;
  roe: number | null;
  debtToEquity: number | null;
  revenueGrowth: number | null;
  operatingMargin: number | null;
  freeCashFlow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  analystTargetPrice: number | null;
  kpis: FundamentalKpiEvaluation[];
  missingFields: string[];
  cached: boolean;
  analysisMode: "AI_HYBRID" | "DETERMINISTIC_FALLBACK";
  analyzedAt: string;
  expiresAt: string;
}

export interface WatchlistEntry {
  id: string;
  ticker: string;
  companyName: string;
  sector: string | null;
  addedAt: string;
}
