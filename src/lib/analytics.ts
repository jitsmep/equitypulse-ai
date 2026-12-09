import { GoogleGenerativeAI } from "@google/generative-ai";
import type {
  AiAnalysisOutput,
  FundamentalKpiEvaluation,
  FutureProofVerdict,
  HeadlineItem,
  HeadlinePolarity,
  HeadlineSentiment,
  MarketBias,
  MetricHealthStatus,
  NormalizedFundamentals,
} from "@/types/analysis";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function formatCurrencyCompact(
  value: number | null,
  currency: string | null
): string {
  if (value === null || !Number.isFinite(value)) return "N/A";
  const symbol = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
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

export function evaluateFundamentalKpis(
  fundamentals: NormalizedFundamentals
): { kpis: FundamentalKpiEvaluation[]; deterministicScore: number } {
  const kpis: FundamentalKpiEvaluation[] = [];
  const points: number[] = [];

  // 1. Revenue Growth
  if (fundamentals.revenueGrowth === null) {
    kpis.push({
      key: "revenueGrowth",
      label: "Revenue Growth",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Top-line YoY growth unavailable",
    });
  } else {
    const pct = fundamentals.revenueGrowth * 100;
    let status: MetricHealthStatus = "MODERATE";
    let score = 60;
    if (pct >= 12) {
      status = "HEALTHY";
      score = 90;
    } else if (pct < 3) {
      status = "WEAK";
      score = 32;
    }
    points.push(score);
    kpis.push({
      key: "revenueGrowth",
      label: "Revenue Growth",
      formattedValue: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
      rawValue: fundamentals.revenueGrowth,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? "Strong top-line expansion (>=12%)"
          : status === "MODERATE"
            ? "Steady growth (3%–12% YoY)"
            : "Muted or contracting revenue (<3%)",
    });
  }

  // 2. Return on Equity (ROE)
  if (fundamentals.roe === null) {
    kpis.push({
      key: "roe",
      label: "Return on Equity",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "ROE data unavailable for ticker",
    });
  } else {
    const pct = fundamentals.roe * 100;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pct >= 15) {
      status = "HEALTHY";
      score = 92;
    } else if (pct < 8) {
      status = "WEAK";
      score = 30;
    }
    points.push(score);
    kpis.push({
      key: "roe",
      label: "Return on Equity",
      formattedValue: `${pct.toFixed(1)}%`,
      rawValue: fundamentals.roe,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? "High capital efficiency (>=15%)"
          : status === "MODERATE"
            ? "Acceptable equity return (8%–15%)"
            : "Low capital return (<8%)",
    });
  }

  // 3. Debt-to-Equity
  if (fundamentals.debtToEquity === null) {
    kpis.push({
      key: "debtToEquity",
      label: "Debt / Equity",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Balance-sheet leverage not reported",
    });
  } else {
    const ratio = fundamentals.debtToEquity;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (ratio <= 0.8) {
      status = "HEALTHY";
      score = 90;
    } else if (ratio > 1.8) {
      status = "WEAK";
      score = 30;
    }
    points.push(score);
    kpis.push({
      key: "debtToEquity",
      label: "Debt / Equity",
      formattedValue: `${ratio.toFixed(2)}x`,
      rawValue: ratio,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? "Conservative leverage (<=0.80x)"
          : status === "MODERATE"
            ? "Manageable debt load (0.80x–1.80x)"
            : "Elevated leverage (>1.80x)",
    });
  }

  // 4. Operating Margin
  if (fundamentals.operatingMargin === null) {
    kpis.push({
      key: "operatingMargin",
      label: "Operating Margin",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Operating profitability unavailable",
    });
  } else {
    const pct = fundamentals.operatingMargin * 100;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pct >= 18) {
      status = "HEALTHY";
      score = 90;
    } else if (pct < 8) {
      status = "WEAK";
      score = 30;
    }
    points.push(score);
    kpis.push({
      key: "operatingMargin",
      label: "Operating Margin",
      formattedValue: `${pct.toFixed(1)}%`,
      rawValue: fundamentals.operatingMargin,
      status,
      benchmarkNote:
        status === "HEALTHY"
          ? "Strong pricing power (>=18%)"
          : status === "MODERATE"
            ? "Balanced operating margin (8%–18%)"
            : "Compressed operating margin (<8%)",
    });
  }

  // 5. Trailing P/E
  if (fundamentals.peRatio === null) {
    kpis.push({
      key: "peRatio",
      label: "Trailing P/E",
      formattedValue: "N/A",
      rawValue: null,
      status: "UNAVAILABLE",
      benchmarkNote: "Earnings multiple unavailable",
    });
  } else {
    const pe = fundamentals.peRatio;
    let status: MetricHealthStatus = "MODERATE";
    let score = 62;
    if (pe > 0 && pe <= 28) {
      status = "HEALTHY";
      score = 84;
    } else if (pe <= 0 || pe > 45) {
      status = "WEAK";
      score = 36;
    }
    points.push(score);
    kpis.push({
      key: "peRatio",
      label: "Trailing P/E",
      formattedValue: `${pe.toFixed(1)}x`,
      rawValue: pe,
      status,
      benchmarkNote:
        fundamentals.forwardPe !== null
          ? `Fwd P/E: ${fundamentals.forwardPe.toFixed(1)}x`
          : status === "HEALTHY"
            ? "Reasonable valuation multiple"
            : status === "MODERATE"
              ? "Growth premium priced in"
              : "Rich or negative earnings multiple",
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
      benchmarkNote: "Cash flow statement field missing",
    });
  } else {
    const fcf = fundamentals.freeCashFlow;
    const status: MetricHealthStatus = fcf > 0 ? "HEALTHY" : "WEAK";
    points.push(fcf > 0 ? 88 : 28);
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
    });
  }

  const deterministicScore =
    points.length > 0
      ? clamp(points.reduce((sum, n) => sum + n, 0) / points.length, 0, 100)
      : 50;

  return { kpis, deterministicScore };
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
      impactReason: "Positive catalyst or growth-oriented coverage supporting sentiment.",
    };
  }
  if (bearHits > bullHits) {
    return {
      sentiment: "BEARISH",
      impactReason: "Headwind, margin pressure, or regulatory risk flagged in coverage.",
    };
  }
  return {
    sentiment: "NEUTRAL",
    impactReason: "Informational market update without strong directional bias.",
  };
}

function buildDeterministicFallback(
  fundamentals: NormalizedFundamentals,
  headlines: HeadlineItem[],
  deterministicScore: number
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

  const bullishCount = headlineSentiments.filter((h) => h.sentiment === "BULLISH").length;
  const bearishCount = headlineSentiments.filter((h) => h.sentiment === "BEARISH").length;
  const totalHeadlines = headlineSentiments.length;

  const sentimentScore =
    totalHeadlines > 0
      ? clamp(((bullishCount - bearishCount) / totalHeadlines) * 100, -100, 100)
      : 0;

  const compositeScore = clamp(
    deterministicScore * 0.65 + ((sentimentScore + 100) / 2) * 0.35,
    0,
    100
  );

  let marketBias: MarketBias = "NEUTRAL";
  if (compositeScore >= 60) marketBias = "BUY_SIDE";
  else if (compositeScore <= 44) marketBias = "SELL_SIDE";

  const biasConfidence = clamp(
    50 + Math.abs(compositeScore - 52) * 1.15,
    45,
    92
  );

  const sectorText = `${fundamentals.sector ?? ""} ${fundamentals.industry ?? ""}`.toLowerCase();
  let sectorAdjustment = 0;
  if (
    sectorText.includes("semiconductor") ||
    sectorText.includes("software") ||
    sectorText.includes("technology") ||
    sectorText.includes("information technology") ||
    sectorText.includes("healthcare") ||
    sectorText.includes("energy")
  ) {
    sectorAdjustment = 8;
  }

  const futureProofScore = clamp(
    deterministicScore * 0.72 + 22 + sectorAdjustment,
    20,
    95
  );

  let futureProofVerdict: FutureProofVerdict = "MODERATE_ADAPTATION_NEEDED";
  if (futureProofScore >= 70) {
    futureProofVerdict = "HIGHLY_FUTURE_PROOF";
  } else if (futureProofScore < 45) {
    futureProofVerdict = "HIGH_DISRUPTION_RISK";
  }

  const sectorLabel = fundamentals.sector || "core operating";
  const industryLabel = fundamentals.industry || "its industry";

  const executiveSummary = `${fundamentals.companyName} (${fundamentals.ticker}) scores ${deterministicScore}/100 on deterministic fundamental health with a news sentiment polarity of ${sentimentScore >= 0 ? "+" : ""}${sentimentScore}. ${
    marketBias === "BUY_SIDE"
      ? "Overall positioning tilts toward Buy-Side Accumulation, supported by balance-sheet resilience and constructive market catalysts."
      : marketBias === "SELL_SIDE"
        ? "Overall positioning tilts toward Sell-Side Distribution due to valuation compression, softer financial ratios, or cautious news flow."
        : "Current signals reflect a balanced Neutral stance as fundamental strengths offset mixed headline catalysts."
  } Over the long term, ${fundamentals.companyName} carries a ${futureProofScore}/100 Future-Proof Demand rating within the ${sectorLabel} sector.`;

  const tailwinds = [
    `Secular capital allocation and scale advantages across ${industryLabel}.`,
    fundamentals.revenueGrowth !== null && fundamentals.revenueGrowth > 0.08
      ? `Healthy top-line momentum (+${(fundamentals.revenueGrowth * 100).toFixed(1)}% YoY) reinforcing market-share durability.`
      : `Enterprise demand resilience and recurring revenue visibility in ${sectorLabel}.`,
    fundamentals.freeCashFlow !== null && fundamentals.freeCashFlow > 0
      ? `Positive free cash flow generation enabling R&D reinvestment and shareholder returns.`
      : `Digital modernization and operating leverage opportunities over multi-year cycles.`,
  ];

  const risks = [
    fundamentals.peRatio !== null && fundamentals.peRatio > 35
      ? `Elevated valuation multiple (${fundamentals.peRatio.toFixed(1)}x trailing P/E) leaves limited margin for earnings misses.`
      : `Macro sensitivity and cyclical demand shifts within ${industryLabel}.`,
    fundamentals.debtToEquity !== null && fundamentals.debtToEquity > 1.2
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

function normalizeFutureProofVerdict(
  raw: unknown,
  score: number
): FutureProofVerdict {
  if (
    raw === "HIGHLY_FUTURE_PROOF" ||
    raw === "MODERATE_ADAPTATION_NEEDED" ||
    raw === "HIGH_DISRUPTION_RISK"
  ) {
    return raw;
  }
  if (score >= 70) return "HIGHLY_FUTURE_PROOF";
  if (score < 45) return "HIGH_DISRUPTION_RISK";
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
  deterministicScore: number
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
        deterministicScore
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
      link: item.link,
      snippet: item.snippet ?? "",
    }));

    const prompt = `You are an institutional equity research analyst and macro sector strategist.
Analyze the following normalized fundamental metrics, deterministic KPI health baseline, and live Google News headlines for ${fundamentals.companyName} (${fundamentals.ticker}).

Company Context:
- Ticker: ${fundamentals.ticker}
- Company Name: ${fundamentals.companyName}
- Exchange: ${fundamentals.exchange ?? "N/A"}
- Currency: ${fundamentals.currency ?? "USD"}
- Sector: ${fundamentals.sector ?? "Unknown"}
- Industry: ${fundamentals.industry ?? "Unknown"}
- Business Summary: ${fundamentals.businessSummary?.slice(0, 700) ?? "Unavailable"}

Normalized Fundamentals:
- Current Price: ${fundamentals.currentPrice ?? "N/A"} (${fundamentals.priceChangePercent !== null ? `${fundamentals.priceChangePercent.toFixed(2)}%` : "N/A"})
- Market Cap: ${fundamentals.marketCap ?? "N/A"}
- Trailing P/E: ${fundamentals.peRatio ?? "N/A"}
- Forward P/E: ${fundamentals.forwardPe ?? "N/A"}
- Return on Equity (ROE): ${fundamentals.roe !== null ? `${(fundamentals.roe * 100).toFixed(2)}%` : "N/A"}
- Debt-to-Equity Ratio: ${fundamentals.debtToEquity !== null ? `${fundamentals.debtToEquity.toFixed(2)}x` : "N/A"}
- Revenue Growth (YoY): ${fundamentals.revenueGrowth !== null ? `${(fundamentals.revenueGrowth * 100).toFixed(2)}%` : "N/A"}
- Operating Margin: ${fundamentals.operatingMargin !== null ? `${(fundamentals.operatingMargin * 100).toFixed(2)}%` : "N/A"}
- Free Cash Flow: ${fundamentals.freeCashFlow ?? "N/A"}
- Missing Balance-Sheet/Metric Fields: ${fundamentals.missingFields.length > 0 ? fundamentals.missingFields.join(", ") : "None"}
- Deterministic KPI Baseline Score: ${deterministicScore}/100
- KPI Breakdown: ${kpis.map((k) => `${k.label}: ${k.formattedValue} (${k.status})`).join(" | ")}

Recent Google News Headlines (${headlineInput.length} items):
${JSON.stringify(headlineInput, null, 2)}

Return ONLY a valid JSON object with this exact schema:
{
  "marketBias": "BUY_SIDE" | "SELL_SIDE" | "NEUTRAL",
  "biasConfidence": number (integer 0 to 100),
  "fundamentalScore": number (integer 0 to 100),
  "sentimentScore": number (integer -100 to 100),
  "futureProofScore": number (integer 0 to 100, evaluating long-term secular tailwinds, moat durability, and AI/tech disruption resilience),
  "futureProofVerdict": "HIGHLY_FUTURE_PROOF" | "MODERATE_ADAPTATION_NEEDED" | "HIGH_DISRUPTION_RISK",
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
      deterministicScore
    );

    const aiHeadlinesRaw = Array.isArray(parsed.headlineSentiments)
      ? (parsed.headlineSentiments as Array<Record<string, unknown>>)
      : [];

    // Reconcile headlineSentiments against original RSS items to guarantee authentic links/dates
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
          matched && typeof matched.impactReason === "string" && matched.impactReason.trim()
            ? matched.impactReason.trim()
            : fallbackItem.impactReason,
      };
    });

    const futureProofScore =
      typeof parsed.futureProofScore === "number"
        ? clamp(parsed.futureProofScore, 0, 100)
        : fallback.futureProofScore;

    const tailwinds =
      Array.isArray(parsed.tailwinds) && parsed.tailwinds.length > 0
        ? parsed.tailwinds
            .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
            .slice(0, 3)
        : fallback.tailwinds;

    const risks =
      Array.isArray(parsed.risks) && parsed.risks.length > 0
        ? parsed.risks
            .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
            .slice(0, 3)
        : fallback.risks;

    while (tailwinds.length < 3 && fallback.tailwinds[tailwinds.length]) {
      tailwinds.push(fallback.tailwinds[tailwinds.length]);
    }
    while (risks.length < 3 && fallback.risks[risks.length]) {
      risks.push(fallback.risks[risks.length]);
    }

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
      sentimentScore:
        typeof parsed.sentimentScore === "number"
          ? clamp(parsed.sentimentScore, -100, 100)
          : fallback.sentimentScore,
      futureProofScore,
      futureProofVerdict: normalizeFutureProofVerdict(
        parsed.futureProofVerdict,
        futureProofScore
      ),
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
        deterministicScore
      ),
      analysisMode: "DETERMINISTIC_FALLBACK",
    };
  }
}
