export type MarketBias = "BUY_SIDE" | "SELL_SIDE" | "NEUTRAL";

export type FutureProofVerdict =
  | "HIGHLY_FUTURE_PROOF"
  | "MODERATE_ADAPTATION_NEEDED"
  | "HIGH_DISRUPTION_RISK";

export type HeadlinePolarity = "BULLISH" | "BEARISH" | "NEUTRAL";

export type MetricHealthStatus = "HEALTHY" | "MODERATE" | "WEAK" | "UNAVAILABLE";

export type SectorProfile =
  | "FINANCIAL_SERVICES"
  | "TECHNOLOGY"
  | "CAPITAL_INTENSIVE"
  | "GENERAL";

export interface FutureProofPillars {
  secularDemandScore: number;
  competitiveMoatScore: number;
  disruptionResilienceScore: number;
  regulatoryHealthScore: number;
}

export interface HeadlineItem {
  title: string;
  source: string;
  pubDate: string;
  link: string;
  snippet?: string;
  ageHours: number;
  recencyWeight: number;
  queryCategory: "COMPANY" | "SECTOR";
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
  roe: number | null;
  debtToEquity: number | null;
  revenueGrowth: number | null;
  operatingMargin: number | null;
  freeCashFlow: number | null;
  profitMargin?: number | null;
  priceToBook?: number | null;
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
  baseWeight?: number;
  appliedWeight?: number;
  metricScore?: number | null;
}

export interface AiAnalysisOutput {
  marketBias: MarketBias;
  biasConfidence: number;
  fundamentalScore: number;
  sentimentScore: number;
  futureProofScore: number;
  futureProofVerdict: FutureProofVerdict;
  futureProofPillars: FutureProofPillars;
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
  sectorProfile: SectorProfile;
  sectorBenchmarkLabel: string;
  verifiedMetricsCount: number;
  totalMetricsCount: number;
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
