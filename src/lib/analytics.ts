import { GoogleGenerativeAI } from "@google/generative-ai";
import type {
  AiAnalysisOutput,
  FundamentalKpiEvaluation,
  FutureProofPillars,
  FutureProofVerdict,
  HeadlineItem,
  HeadlinePolarity,
  HeadlineSentiment,
  MarketBias,
  MetricHealthStatus,
  NormalizedFundamentals,
  SectorProfile,
} from "@/types/analysis";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Unit sanity check: Yahoo Finance ratios (roe, revenueGrowth, operatingMargin)
 * are decimals (0.24 = 24%). Guard against already-percentage values without double-multiplying.
 */
function toPercentageDisplay(ratio: number): number {
  if (Math.abs(ratio) > 5) {
    return ratio;
  }
  return ratio * 100;
}

export function classifySectorProfile(
  sector: string | null,
  industry: string | null
): { profile: SectorProfile; label: string } {
  const combined = `${sector ?? ""} ${industry ?? ""}`.toLowerCase();

  if (
    /financial|bank|insurance|credit|capital markets|asset management|lending|nbfc/.test(
      combined
    )
  ) {
    return {
      profile: "FINANCIAL_SERVICES",
      label: sector || "Financial Services",
    };
  }

  if (
    /technology|software|semiconductor|internet|it services|cloud|cyber|electronic|ai|computer/.test(
      combined
    )
  ) {
    return {
      profile: "TECHNOLOGY",
      label: sector || "Technology & Software",
    };
  }

  if (
    /energy|oil|gas|industrial|auto|automotive|materials|utilities|manufacturing|metals|mining|telecom|infrastructure|aerospace/.test(
      combined
    )
  ) {
    return {
      profile: "CAPITAL_INTENSIVE",
      label: sector || "Capital-Intensive / Industrials",
    };
  }

  return {
    profile: "GENERAL",
    label: sector || "General Equities",
  };
}

export function formatCurrencyCompact(
  value: number | null,
  currency: string | null
): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  const symbol =
    currency === "INR"
      ? "₹"
      : currency === "EUR"
        ? "€"
        : currency === "GBP"
          ? "£"
          : "$";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (currency === "INR") {
    const crores = abs / 1e7;
    if (crores >= 1000) {
      return `${sign}${symbol}${(crores / 1000).toFixed(2)}K Cr`;
    }
    if (crores >= 1) {
      return `${sign}${symbol}${crores.toFixed(0)} Cr`;
    }
  }

  if (abs >= 1e12) return `${sign}${symbol}${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}${symbol}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${symbol}${(abs / 1e6).toFixed(1)}M`;
  return `${sign}${symbol}${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

const SECTOR_WEIGHTS: Record<
  SectorProfile,
  Record<FundamentalKpiEvaluation["key"], number>
> = {
  FINANCIAL_SERVICES: {
    revenueGrowth: 0.25,
    roe: 0.30,
    debtToEquity: 0, // Excluded: banks operate on leverage
    operatingMargin: 0.25,
    peRatio: 0.20,
    freeCashFlow: 0, // Often N/A or non-standard for banks
  },
  TECHNOLOGY: {
    revenueGrowth: 0.20,
    roe: 0.20,
    debtToEquity: 0.12,
    operatingMargin: 0.20,
    peRatio: 0.13,
    freeCashFlow: 0.15,
  },
  CAPITAL_INTENSIVE: {
    revenueGrowth: 0.16,
    roe: 0.16,
    debtToEquity: 0.14,
    operatingMargin: 0.20,
    peRatio: 0.12,
    freeCashFlow: 0.22,
  },
  GENERAL: {
    revenueGrowth: 0.18,
    roe: 0.18,
    debtToEquity: 0.16,
    operatingMargin: 0.18,
    peRatio: 0.14,
    freeCashFlow: 0.16,
  },
};

export function evaluateFundamentalKpis(
  fundamentals: NormalizedFundamentals
): {
  kpis: FundamentalKpiEvaluation[];
  deterministicScore: number;
  sectorProfile: SectorProfile;
  sectorBenchmarkLabel: string;
  verifiedMetricsCount: number;
  totalMetricsCount: number;
} {
  const { profile, label } = classifySectorProfile(
    fundamentals.sector,
    fundamentals.industry
  );
  const baseWeights = SECTOR_WEIGHTS[profile];
  const kpis: FundamentalKpiEvaluation[] = [];

  // 1. Revenue Growth
  if (fundamentals.revenueGrowth === null) {
    kpis.push({
      key: "revenueGrowth",
      label: "Revenue Growth",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Top-line YoY growth unavailable",
      baseWeight: baseWeights.revenueGrowth,
      metricScore: null,
    });
  } else {
    const pct = toPercentageDisplay(fundamentals.revenueGrowth);
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pct >= 12) {
      status = "HEALTHY";
      score = 90;
    } else if (pct < 3) {
      status = "WEAK";
      score = 32;
    }
    kpis.push({
      key: "revenueGrowth",
      label:
        profile === "FINANCIAL_SERVICES"
          ? "Revenue / Interest Growth"
          : "Revenue Growth",
      formattedValue: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
      rawValue: fundamentals.revenueGrowth,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? "Strong top-line expansion (>=12%)"
          : status === "MODERATE"
            ? "Steady growth (3%–12% YoY)"
            : "Muted or contracting revenue (<3%)",
      baseWeight: baseWeights.revenueGrowth,
      metricScore: score,
    });
  }

  // 2. Return on Equity (ROE) — Tech enforces >18% healthy
  if (fundamentals.roe === null) {
    kpis.push({
      key: "roe",
      label: "Return on Equity",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "ROE data unavailable for ticker",
      baseWeight: baseWeights.roe,
      metricScore: null,
    });
  } else {
    const pct = toPercentageDisplay(fundamentals.roe);
    const healthyMin = profile === "TECHNOLOGY" ? 18 : 15;
    const moderateMin = profile === "TECHNOLOGY" ? 10 : 8;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pct >= healthyMin) {
      status = "HEALTHY";
      score = 92;
    } else if (pct < moderateMin) {
      status = "WEAK";
      score = 30;
    }
    kpis.push({
      key: "roe",
      label: "Return on Equity",
      formattedValue: `${pct.toFixed(1)}%`,
      rawValue: fundamentals.roe,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? `High capital efficiency (>=${healthyMin}%)`
          : status === "MODERATE"
            ? `Acceptable equity return (${moderateMin}%–${healthyMin}%)`
            : `Low capital return (<${moderateMin}%)`,
      baseWeight: baseWeights.roe,
      metricScore: score,
    });
  }

  // 3. Debt-to-Equity — Financial Services excluded from penalty; Capital-Intensive allows up to 1.2x
  if (profile === "FINANCIAL_SERVICES") {
    const ratio = fundamentals.debtToEquity;
    kpis.push({
      key: "debtToEquity",
      label: "Debt / Equity",
      formattedValue: ratio !== null ? `${ratio.toFixed(2)}x` : "N/A",
      rawValue: ratio,
      status: ratio !== null ? "MODERATE" : "UNAVAILABLE",
      benchmarkNote: "Excluded for banks (deposit/leverage model)",
      baseWeight: 0,
      metricScore: null,
    });
  } else if (fundamentals.debtToEquity === null) {
    kpis.push({
      key: "debtToEquity",
      label: "Debt / Equity",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Balance-sheet leverage not reported",
      baseWeight: baseWeights.debtToEquity,
      metricScore: null,
    });
  } else {
    const ratio = fundamentals.debtToEquity;
    const healthyMax = profile === "CAPITAL_INTENSIVE" ? 1.2 : 0.8;
    const moderateMax = profile === "CAPITAL_INTENSIVE" ? 2.2 : 1.8;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (ratio <= healthyMax) {
      status = "HEALTHY";
      score = 90;
    } else if (ratio > moderateMax) {
      status = "WEAK";
      score = 30;
    }
    kpis.push({
      key: "debtToEquity",
      label: "Debt / Equity",
      formattedValue: `${ratio.toFixed(2)}x`,
      rawValue: ratio,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? `Conservative leverage (<=${healthyMax.toFixed(2)}x)`
          : status === "MODERATE"
            ? `Manageable debt (${healthyMax.toFixed(2)}x–${moderateMax.toFixed(2)}x)`
            : `Elevated leverage (>${moderateMax.toFixed(2)}x)`,
      baseWeight: baseWeights.debtToEquity,
      metricScore: score,
    });
  }

  // 4. Operating Margin (or Net Profit Margin fallback for Financial Services)
  const effectiveMargin =
    profile === "FINANCIAL_SERVICES"
      ? fundamentals.operatingMargin ?? fundamentals.profitMargin ?? null
      : fundamentals.operatingMargin;

  if (effectiveMargin === null) {
    kpis.push({
      key: "operatingMargin",
      label:
        profile === "FINANCIAL_SERVICES"
          ? "Net / Operating Margin"
          : "Operating Margin",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Margin data unavailable",
      baseWeight: baseWeights.operatingMargin,
      metricScore: null,
    });
  } else {
    const pct = toPercentageDisplay(effectiveMargin);
    const healthyMin = profile === "TECHNOLOGY" ? 20 : 18;
    const moderateMin = profile === "TECHNOLOGY" ? 10 : 8;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pct >= healthyMin) {
      status = "HEALTHY";
      score = 90;
    } else if (pct < moderateMin) {
      status = "WEAK";
      score = 30;
    }
    kpis.push({
      key: "operatingMargin",
      label:
        profile === "FINANCIAL_SERVICES" && fundamentals.operatingMargin === null
          ? "Net Profit Margin"
          : "Operating Margin",
      formattedValue: `${pct.toFixed(1)}%`,
      rawValue: effectiveMargin,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? `Strong pricing power (>=${healthyMin}%)`
          : status === "MODERATE"
            ? `Balanced margin (${moderateMin}%–${healthyMin}%)`
            : `Compressed margin (<${moderateMin}%)`,
      baseWeight: baseWeights.operatingMargin,
      metricScore: score,
    });
  }

  // 5. Trailing P/E — Tech allows up to 35x moderate when Revenue Growth > 12%
  if (fundamentals.peRatio === null) {
    kpis.push({
      key: "peRatio",
      label: "Trailing P/E",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Earnings multiple unavailable",
      baseWeight: baseWeights.peRatio,
      metricScore: null,
    });
  } else {
    const pe = fundamentals.peRatio;
    const revPct =
      fundamentals.revenueGrowth !== null
        ? toPercentageDisplay(fundamentals.revenueGrowth)
        : 0;
    const isHighGrowthTech = profile === "TECHNOLOGY" && revPct > 12;
    const healthyMax = isHighGrowthTech ? 30 : 28;
    const moderateMax = isHighGrowthTech ? 45 : 40;

    let status: MetricHealthStatus = "MODERATE";
    let score = 64;
    if (pe > 0 && pe <= healthyMax) {
      status = "HEALTHY";
      score = 86;
    } else if (pe <= 0 || pe > moderateMax) {
      status = "WEAK";
      score = 36;
    } else if (isHighGrowthTech && pe <= 35) {
      status = "MODERATE";
      score = 72;
    }

    const pbNote =
      profile === "FINANCIAL_SERVICES" &&
      fundamentals.priceToBook !== null &&
      fundamentals.priceToBook !== undefined
        ? ` • P/B: ${fundamentals.priceToBook.toFixed(2)}x`
        : "";

    kpis.push({
      key: "peRatio",
      label: "Trailing P/E",
      formattedValue: `${pe.toFixed(1)}x`,
      rawValue: pe,
      status,
      benchmarkNote:
        fundamentals.forwardPe !== null
          ? `Fwd P/E: ${fundamentals.forwardPe.toFixed(1)}x${pbNote}`
          : status === "HEALTHY"
            ? `Reasonable multiple (<=${healthyMax}x)${pbNote}`
            : status === "MODERATE"
              ? `Growth premium priced in${pbNote}`
              : `Rich or negative earnings multiple${pbNote}`,
      baseWeight: baseWeights.peRatio,
      metricScore: score,
    });
  }

  // 6. Free Cash Flow
  if (fundamentals.freeCashFlow === null) {
    kpis.push({
      key: "freeCashFlow",
      label: "Free Cash Flow",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote:
        profile === "FINANCIAL_SERVICES"
          ? "Standard FCF N/A for banks"
          : "Cash flow statement field missing",
      baseWeight: baseWeights.freeCashFlow,
      metricScore: null,
    });
  } else {
    const fcf = fundamentals.freeCashFlow;
    const status: MetricHealthStatus = fcf > 0 ? "HEALTHY" : "WEAK";
    kpis.push({
      key: "freeCashFlow",
      label: "Free Cash Flow",
      formattedValue: formatCurrencyCompact(fcf, fundamentals.currency),
      rawValue: fcf,
      status,
      benchmarkNote:
        fcf > 0
          ? "Positive internal cash generation"
          : "Negative FCF / cash burn",
      baseWeight: baseWeights.freeCashFlow,
      metricScore: fcf > 0 ? 88 : 28,
    });
  }

  // Dynamic Missing-Data Re-Weighting
  const totalAvailableWeight = kpis.reduce(
    (sum, k) =>
      k.metricScore !== null && k.metricScore !== undefined && (k.baseWeight ?? 0) > 0
        ? sum + (k.baseWeight ?? 0)
        : sum,
    0
  );

  let weightedSum = 0;
  for (const kpi of kpis) {
    if (
      kpi.metricScore !== null &&
      kpi.metricScore !== undefined &&
      (kpi.baseWeight ?? 0) > 0 &&
      totalAvailableWeight > 0
    ) {
      const normalizedWeight = (kpi.baseWeight ?? 0) / totalAvailableWeight;
      kpi.appliedWeight = Number(normalizedWeight.toFixed(4));
      weightedSum += normalizedWeight * kpi.metricScore;
    } else {
      kpi.appliedWeight = 0;
    }
  }

  const deterministicScore =
    totalAvailableWeight > 0 ? clamp(weightedSum, 0, 100) : 50;

  const verifiedMetricsCount = kpis.filter(
    (k) => k.status !== "UNAVAILABLE"
  ).length;

  return {
    kpis,
    deterministicScore,
    sectorProfile: profile,
    sectorBenchmarkLabel: label,
    verifiedMetricsCount,
    totalMetricsCount: kpis.length,
  };
}

const BULLISH_KEYWORDS = [
  "surge",
  "surges",
  "rally",
  "rallies",
  "beat",
  "beats",
  "record",
  "upgrade",
  "upgraded",
  "growth",
  "profit",
  "expansion",
  "partnership",
  "contract",
  "deal",
  "bullish",
  "outperform",
  "ai",
  "demand",
  "dividend",
  "buyback",
  "gain",
  "jumps",
  "soars",
  "wins",
];

const BEARISH_KEYWORDS = [
  "drop",
  "drops",
  "fall",
  "falls",
  "slump",
  "miss",
  "misses",
  "downgrade",
  "downgraded",
  "lawsuit",
  "probe",
  "investigation",
  "layoff",
  "layoffs",
  "cut",
  "cuts",
  "warning",
  "bearish",
  "underperform",
  "debt",
  "fine",
  "penalty",
  "decline",
  "loss",
  "plunge",
  "tariff",
  "delay",
];

function classifyHeadlineDeterministic(item: HeadlineItem): {
  sentiment: HeadlinePolarity;
  impactReason: string;
} {
  const text = `${item.title} ${item.snippet ?? ""}`.toLowerCase();
  let bullHits = 0;
  let bearHits = 0;

  for (const kw of BULLISH_KEYWORDS) {
    if (text.includes(kw)) bullHits += 1;
  }
  for (const kw of BEARISH_KEYWORDS) {
    if (text.includes(kw)) bearHits += 1;
  }

  if (bullHits > bearHits) {
    return {
      sentiment: "BULLISH",
      impactReason:
        "Positive catalyst or growth-oriented coverage supporting sentiment.",
    };
  }
  if (bearHits > bullHits) {
    return {
      sentiment: "BEARISH",
      impactReason:
        "Headwind, margin pressure, or regulatory risk flagged in coverage.",
    };
  }
  return {
    sentiment: "NEUTRAL",
    impactReason: "Informational market update without strong directional bias.",
  };
}

export function computeWeightedSentimentScore(
  sentiments: HeadlineSentiment[],
  sourceHeadlines: HeadlineItem[]
): number {
  if (sentiments.length === 0) return 0;
  let weightedSum = 0;
  let totalWeight = 0;

  sentiments.forEach((item, idx) => {
    const weight = sourceHeadlines[idx]?.recencyWeight ?? 1;
    const val =
      item.sentiment === "BULLISH" ? 1 : item.sentiment === "BEARISH" ? -1 : 0;
    weightedSum += val * weight;
    totalWeight += weight;
  });

  if (totalWeight === 0) return 0;
  return clamp((weightedSum / totalWeight) * 100, -100, 100);
}

export function computeFutureProofFromPillars(
  pillars: FutureProofPillars
): number {
  return clamp(
    0.35 * pillars.secularDemandScore +
      0.25 * pillars.competitiveMoatScore +
      0.25 * pillars.disruptionResilienceScore +
      0.15 * pillars.regulatoryHealthScore,
    0,
    100
  );
}

function buildDeterministicFallback(
  fundamentals: NormalizedFundamentals,
  headlines: HeadlineItem[],
  deterministicScore: number,
  sectorProfile: SectorProfile
): AiAnalysisOutput {
  const headlineSentiments: HeadlineSentiment[] = headlines.map((item) => {
    const { sentiment, impactReason } = classifyHeadlineDeterministic(item);
    return {
      title: item.title,
      source: item.source,
      pubDate: item.pubDate,
      link: item.link,
      sentiment,
      impactReason,
    };
  });

  const sentimentScore = computeWeightedSentimentScore(
    headlineSentiments,
    headlines
  );

  // Hybrid equation: 0.60 * Fundamental Score + 0.40 * Normalized Sentiment
  const normalizedSentiment = (sentimentScore + 100) / 2;
  const compositeScore = clamp(
    0.6 * deterministicScore + 0.4 * normalizedSentiment,
    0,
    100
  );

  let marketBias: MarketBias = "NEUTRAL";
  if (compositeScore >= 60) marketBias = "BUY_SIDE";
  else if (compositeScore <= 44) marketBias = "SELL_SIDE";

  const biasConfidence = clamp(50 + Math.abs(compositeScore - 52) * 1.15, 45, 92);

  const sectorBonus =
    sectorProfile === "TECHNOLOGY"
      ? 6
      : sectorProfile === "FINANCIAL_SERVICES"
        ? 4
        : 0;

  const futureProofPillars: FutureProofPillars = {
    secularDemandScore: clamp(
      deterministicScore * 0.65 + normalizedSentiment * 0.25 + 6 + sectorBonus,
      20,
      96
    ),
    competitiveMoatScore: clamp(deterministicScore * 0.85 + 8, 20, 96),
    disruptionResilienceScore: clamp(
      deterministicScore * 0.65 + 18 + sectorBonus,
      20,
      95
    ),
    regulatoryHealthScore: clamp(normalizedSentiment * 0.5 + 32, 25, 95),
  };

  const futureProofScore = computeFutureProofFromPillars(futureProofPillars);

  let futureProofVerdict: FutureProofVerdict = "MODERATE_ADAPTATION_NEEDED";
  if (futureProofScore >= 75) {
    futureProofVerdict = "HIGHLY_FUTURE_PROOF";
  } else if (futureProofScore < 50) {
    futureProofVerdict = "HIGH_DISRUPTION_RISK";
  }

  const sectorLabel = fundamentals.sector || "core operating";
  const industryLabel = fundamentals.industry || "its industry";

  const executiveSummary = `${fundamentals.companyName} (${fundamentals.ticker}) scores ${deterministicScore}/100 on sector-calibrated fundamental health with a recency-weighted news sentiment of ${sentimentScore >= 0 ? "+" : ""}${sentimentScore}. ${
    marketBias === "BUY_SIDE"
      ? "Overall positioning tilts toward Buy-Side Accumulation, supported by balance-sheet resilience and constructive market catalysts."
      : marketBias === "SELL_SIDE"
        ? "Overall positioning tilts toward Sell-Side Distribution due to valuation compression, softer financial ratios, or cautious news flow."
        : "Current signals reflect a balanced Neutral stance as fundamental strengths offset mixed headline catalysts."
  } Over the long term, ${fundamentals.companyName} carries a ${futureProofScore}/100 Future-Proof Demand rating within the ${sectorLabel} sector.`;

  const tailwinds = [
    `Secular capital allocation and scale advantages across ${industryLabel}.`,
    fundamentals.revenueGrowth !== null && fundamentals.revenueGrowth > 0.08
      ? `Healthy top-line momentum (+${toPercentageDisplay(fundamentals.revenueGrowth).toFixed(1)}% YoY) reinforcing market-share durability.`
      : `Enterprise demand resilience and recurring revenue visibility in ${sectorLabel}.`,
    fundamentals.freeCashFlow !== null && fundamentals.freeCashFlow > 0
      ? `Positive free cash flow generation enabling R&D reinvestment and shareholder returns.`
      : `Digital modernization and operating leverage opportunities over multi-year cycles.`,
  ];

  const risks = [
    fundamentals.peRatio !== null && fundamentals.peRatio > 35
      ? `Elevated valuation multiple (${fundamentals.peRatio.toFixed(1)}x trailing P/E) leaves limited margin for earnings misses.`
      : `Macro sensitivity and cyclical demand shifts within ${industryLabel}.`,
    fundamentals.debtToEquity !== null &&
    fundamentals.debtToEquity > 1.2 &&
    sectorProfile !== "FINANCIAL_SERVICES"
      ? `Higher financial leverage (${fundamentals.debtToEquity.toFixed(2)}x D/E) increases sensitivity to interest-rate cycles.`
      : `Competitive intensity and margin pressure from emerging substitutes or pricing wars.`,
    `Regulatory, geopolitical, or supply-chain disruptions impacting near-term execution.`,
  ];

  return {
    marketBias,
    biasConfidence,
    fundamentalScore: deterministicScore,
    sentimentScore,
    futureProofScore,
    futureProofVerdict,
    futureProofPillars,
    headlineSentiments,
    executiveSummary,
    tailwinds,
    risks,
  };
}

function normalizeMarketBias(raw: unknown): MarketBias {
  if (raw === "BUY_SIDE" || raw === "SELL_SIDE" || raw === "NEUTRAL") {
    return raw;
  }
  return "NEUTRAL";
}

function normalizeFutureProofVerdict(score: number): FutureProofVerdict {
  if (score >= 75) return "HIGHLY_FUTURE_PROOF";
  if (score < 50) return "HIGH_DISRUPTION_RISK";
  return "MODERATE_ADAPTATION_NEEDED";
}

function normalizePolarity(raw: unknown): HeadlinePolarity {
  if (raw === "BULLISH" || raw === "BEARISH" || raw === "NEUTRAL") {
    return raw;
  }
  return "NEUTRAL";
}

export async function runHybridAiAnalysis(
  fundamentals: NormalizedFundamentals,
  headlines: HeadlineItem[],
  kpis: FundamentalKpiEvaluation[],
  deterministicScore: number,
  sectorProfile: SectorProfile
): Promise<{
  analysis: AiAnalysisOutput;
  analysisMode: "AI_HYBRID" | "DETERMINISTIC_FALLBACK";
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const isPlaceholderKey =
    !apiKey ||
    apiKey === "your_gemini_api_key_here" ||
    apiKey.toLowerCase().includes("replace");

  if (isPlaceholderKey) {
    return {
      analysis: buildDeterministicFallback(
        fundamentals,
        headlines,
        deterministicScore,
        sectorProfile
      ),
      analysisMode: "DETERMINISTIC_FALLBACK",
    };
  }

  const candidateModels = [
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
  ];

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const headlineInput = headlines.map((item, idx) => ({
      index: idx,
      title: item.title,
      source: item.source,
      pubDate: item.pubDate,
      ageHours: item.ageHours,
      recencyWeight: item.recencyWeight,
      queryCategory: item.queryCategory,
      link: item.link,
      snippet: item.snippet ?? "",
    }));

    const prompt = `You are an institutional equity research analyst and macro sector strategist.
Analyze the following sector-calibrated fundamental metrics, deterministic KPI health baseline, and recency-weighted Google News headlines for ${fundamentals.companyName} (${fundamentals.ticker}).

Company Context:
- Ticker: ${fundamentals.ticker}
- Company Name: ${fundamentals.companyName}
- Exchange: ${fundamentals.exchange ?? "N/A"}
- Currency: ${fundamentals.currency ?? "USD"}
- Sector: ${fundamentals.sector ?? "Unknown"} (Profile: ${sectorProfile})
- Industry: ${fundamentals.industry ?? "Unknown"}
- Business Summary: ${fundamentals.businessSummary?.slice(0, 700) ?? "Unavailable"}

Normalized Fundamentals:
- Current Price: ${fundamentals.currentPrice ?? "N/A"} (${fundamentals.priceChangePercent !== null ? `${fundamentals.priceChangePercent.toFixed(2)}%` : "N/A"})
- Market Cap: ${fundamentals.marketCap ?? "N/A"}
- Trailing P/E: ${fundamentals.peRatio ?? "N/A"}
- Forward P/E: ${fundamentals.forwardPe ?? "N/A"}
- Return on Equity (ROE): ${fundamentals.roe !== null ? `${toPercentageDisplay(fundamentals.roe).toFixed(2)}%` : "N/A"}
- Debt-to-Equity Ratio: ${fundamentals.debtToEquity !== null ? `${fundamentals.debtToEquity.toFixed(2)}x` : "N/A"}
- Revenue Growth (YoY): ${fundamentals.revenueGrowth !== null ? `${toPercentageDisplay(fundamentals.revenueGrowth).toFixed(2)}%` : "N/A"}
- Operating Margin: ${fundamentals.operatingMargin !== null ? `${toPercentageDisplay(fundamentals.operatingMargin).toFixed(2)}%` : "N/A"}
- Free Cash Flow: ${fundamentals.freeCashFlow ?? "N/A"}
- Missing Balance-Sheet/Metric Fields: ${fundamentals.missingFields.length > 0 ? fundamentals.missingFields.join(", ") : "None"}
- Sector-Calibrated Deterministic Fundamental Score: ${deterministicScore}/100
- KPI Breakdown: ${kpis.map((k) => `${k.label}: ${k.formattedValue} (${k.status}, weight ${Math.round((k.appliedWeight ?? 0) * 100)}%)`).join(" | ")}

Recent Google News Headlines (${headlineInput.length} items — items with recencyWeight=2 are from the last 7 days and MUST carry 2x sentiment weight):
${JSON.stringify(headlineInput, null, 2)}

Return ONLY a valid JSON object with this exact schema:
{
  "marketBias": "BUY_SIDE" | "SELL_SIDE" | "NEUTRAL",
  "biasConfidence": number (integer 0 to 100),
  "fundamentalScore": number (integer 0 to 100, anchored closely to the sector-calibrated baseline ${deterministicScore}),
  "sentimentScore": number (integer -100 to 100, weighting recencyWeight=2 headlines twice as heavily as recencyWeight=1 headlines),
  "secularDemandScore": number (integer 0 to 100: is core product/service demand growing over a 5-10 year horizon?),
  "competitiveMoatScore": number (integer 0 to 100: pricing power, high ROE, and switching costs evidenced by margins and market position),
  "disruptionResilienceScore": number (integer 0 to 100: resistance to AI, technological obsolescence, or commodity cyclicality),
  "regulatoryHealthScore": number (integer 0 to 100: absence of severe antitrust, tariff, or compliance headwinds in recent news),
  "headlineSentiments": [
    {
      "index": number (matching input headline index),
      "title": string,
      "source": string,
      "pubDate": string,
      "link": string,
      "sentiment": "BULLISH" | "BEARISH" | "NEUTRAL",
      "impactReason": string (concise 1-line explanation under 110 chars)
    }
  ],
  "executiveSummary": string (3 to 4 crisp plain-English sentences explaining the Buy-Side/Sell-Side thesis and long-term demand outlook),
  "tailwinds": [string, string, string] (exactly 3 concise long-term structural demand drivers),
  "risks": [string, string, string] (exactly 3 concise structural or fundamental risks)
}`;

    let rawText = "";
    let lastError: unknown = null;
    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        });
        const result = await model.generateContent(prompt);
        rawText = result.response.text();
        if (rawText) break;
      } catch (modelErr) {
        lastError = modelErr;
      }
    }

    if (!rawText) {
      throw lastError ?? new Error("All Gemini models failed to respond");
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;

    const fallback = buildDeterministicFallback(
      fundamentals,
      headlines,
      deterministicScore,
      sectorProfile
    );

    const aiHeadlinesRaw = Array.isArray(parsed.headlineSentiments)
      ? (parsed.headlineSentiments as Array<Record<string, unknown>>)
      : [];

    const headlineSentiments: HeadlineSentiment[] = headlines.map((orig, idx) => {
      const matched =
        aiHeadlinesRaw.find((h) => h.index === idx) ||
        aiHeadlinesRaw[idx] ||
        null;
      const fallbackItem = fallback.headlineSentiments[idx];

      return {
        title: orig.title,
        source: orig.source,
        pubDate: orig.pubDate,
        link: orig.link,
        sentiment: matched
          ? normalizePolarity(matched.sentiment)
          : fallbackItem.sentiment,
        impactReason:
          matched &&
          typeof matched.impactReason === "string" &&
          matched.impactReason.trim()
            ? matched.impactReason.trim()
            : fallbackItem.impactReason,
      };
    });

    const futureProofPillars: FutureProofPillars = {
      secularDemandScore:
        typeof parsed.secularDemandScore === "number"
          ? clamp(parsed.secularDemandScore, 0, 100)
          : fallback.futureProofPillars.secularDemandScore,
      competitiveMoatScore:
        typeof parsed.competitiveMoatScore === "number"
          ? clamp(parsed.competitiveMoatScore, 0, 100)
          : fallback.futureProofPillars.competitiveMoatScore,
      disruptionResilienceScore:
        typeof parsed.disruptionResilienceScore === "number"
          ? clamp(parsed.disruptionResilienceScore, 0, 100)
          : fallback.futureProofPillars.disruptionResilienceScore,
      regulatoryHealthScore:
        typeof parsed.regulatoryHealthScore === "number"
          ? clamp(parsed.regulatoryHealthScore, 0, 100)
          : fallback.futureProofPillars.regulatoryHealthScore,
    };

    // Deterministic TypeScript weighted average of the 4 pillars
    const futureProofScore = computeFutureProofFromPillars(futureProofPillars);

    const tailwinds =
      Array.isArray(parsed.tailwinds) && parsed.tailwinds.length > 0
        ? parsed.tailwinds
            .filter(
              (t): t is string => typeof t === "string" && t.trim().length > 0
            )
            .slice(0, 3)
        : fallback.tailwinds;

    const risks =
      Array.isArray(parsed.risks) && parsed.risks.length > 0
        ? parsed.risks
            .filter(
              (r): r is string => typeof r === "string" && r.trim().length > 0
            )
            .slice(0, 3)
        : fallback.risks;

    while (tailwinds.length < 3 && fallback.tailwinds[tailwinds.length]) {
      tailwinds.push(fallback.tailwinds[tailwinds.length]);
    }
    while (risks.length < 3 && fallback.risks[risks.length]) {
      risks.push(fallback.risks[risks.length]);
    }

    const sentimentScore =
      typeof parsed.sentimentScore === "number"
        ? clamp(parsed.sentimentScore, -100, 100)
        : computeWeightedSentimentScore(headlineSentiments, headlines);

    const analysis: AiAnalysisOutput = {
      marketBias: normalizeMarketBias(parsed.marketBias),
      biasConfidence:
        typeof parsed.biasConfidence === "number"
          ? clamp(parsed.biasConfidence, 0, 100)
          : fallback.biasConfidence,
      fundamentalScore:
        typeof parsed.fundamentalScore === "number"
          ? clamp(parsed.fundamentalScore, 0, 100)
          : deterministicScore,
      sentimentScore,
      futureProofScore,
      futureProofVerdict: normalizeFutureProofVerdict(futureProofScore),
      futureProofPillars,
      headlineSentiments,
      executiveSummary:
        typeof parsed.executiveSummary === "string" &&
        parsed.executiveSummary.trim().length > 20
          ? parsed.executiveSummary.trim()
          : fallback.executiveSummary,
      tailwinds,
      risks,
    };

    return { analysis, analysisMode: "AI_HYBRID" };
  } catch (err) {
    console.warn("Gemini analysis failed, using deterministic fallback:", err);
    return {
      analysis: buildDeterministicFallback(
        fundamentals,
        headlines,
        deterministicScore,
        sectorProfile
      ),
      analysisMode: "DETERMINISTIC_FALLBACK",
    };
  }
}
