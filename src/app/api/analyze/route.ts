import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  fetchGoogleNewsHeadlines,
  fetchNormalizedFundamentals,
  TickerNotFoundError,
} from "@/lib/market-data";
import {
  evaluateFundamentalKpis,
  runHybridAiAnalysis,
} from "@/lib/analytics";
import type {
  EquityAnalysisResult,
  FutureProofPillars,
  FutureProofVerdict,
  HeadlineSentiment,
  MarketBias,
  NormalizedFundamentals,
} from "@/types/analysis";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const TICKER_REGEX = /^[A-Z0-9.^=-]{1,20}$/;

function sanitizeTicker(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const cleaned = input.trim().toUpperCase();
  if (!TICKER_REGEX.test(cleaned)) return null;
  return cleaned;
}

async function analyzeTicker(
  ticker: string,
  forceRefresh: boolean
): Promise<EquityAnalysisResult> {
  // 1. Check 6-hour PostgreSQL cache if available
  if (prisma && !forceRefresh) {
    try {
      const cached = await prisma.analysisReport.findUnique({
        where: { ticker },
      });

      if (cached && cached.expiresAt > new Date()) {
        const snapshot = (cached.rawSnapshot ?? {}) as Partial<{
          fiftyTwoWeekHigh: number | null;
          fiftyTwoWeekLow: number | null;
          analystTargetPrice: number | null;
          profitMargin: number | null;
          priceToBook: number | null;
          missingFields: string[];
          analysisMode: "AI_HYBRID" | "DETERMINISTIC_FALLBACK";
          futureProofPillars: FutureProofPillars;
        }>;

        const reconstructedFundamentals: NormalizedFundamentals = {
          ticker: cached.ticker,
          companyName: cached.companyName,
          exchange: cached.exchange,
          currency: cached.currency,
          currentPrice: cached.currentPrice,
          priceChangePercent: cached.priceChangePercent,
          marketCap: cached.marketCap,
          sector: cached.sector,
          industry: cached.industry,
          businessSummary: null,
          peRatio: cached.peRatio,
          forwardPe: cached.forwardPe,
          roe: cached.roe,
          debtToEquity: cached.debtToEquity,
          revenueGrowth: cached.revenueGrowth,
          operatingMargin: cached.operatingMargin,
          freeCashFlow: cached.freeCashFlow,
          profitMargin: snapshot.profitMargin ?? null,
          priceToBook: snapshot.priceToBook ?? null,
          fiftyTwoWeekHigh: snapshot.fiftyTwoWeekHigh ?? null,
          fiftyTwoWeekLow: snapshot.fiftyTwoWeekLow ?? null,
          analystTargetPrice: snapshot.analystTargetPrice ?? null,
          recommendationKey: null,
          missingFields: snapshot.missingFields ?? [],
        };

        const {
          kpis,
          sectorProfile,
          sectorBenchmarkLabel,
          verifiedMetricsCount,
          totalMetricsCount,
        } = evaluateFundamentalKpis(reconstructedFundamentals);

        const futureProofPillars: FutureProofPillars =
          snapshot.futureProofPillars ?? {
            secularDemandScore: cached.futureProofScore,
            competitiveMoatScore: cached.futureProofScore,
            disruptionResilienceScore: cached.futureProofScore,
            regulatoryHealthScore: cached.futureProofScore,
          };

        return {
          ticker: cached.ticker,
          companyName: cached.companyName,
          exchange: cached.exchange,
          currency: cached.currency,
          currentPrice: cached.currentPrice,
          priceChangePercent: cached.priceChangePercent,
          marketCap: cached.marketCap,
          sector: cached.sector,
          industry: cached.industry,
          sectorProfile,
          sectorBenchmarkLabel,
          verifiedMetricsCount,
          totalMetricsCount,
          peRatio: cached.peRatio,
          forwardPe: cached.forwardPe,
          roe: cached.roe,
          debtToEquity: cached.debtToEquity,
          revenueGrowth: cached.revenueGrowth,
          operatingMargin: cached.operatingMargin,
          freeCashFlow: cached.freeCashFlow,
          fiftyTwoWeekHigh: snapshot.fiftyTwoWeekHigh ?? null,
          fiftyTwoWeekLow: snapshot.fiftyTwoWeekLow ?? null,
          analystTargetPrice: snapshot.analystTargetPrice ?? null,
          kpis,
          missingFields: snapshot.missingFields ?? [],
          marketBias: cached.marketBias as MarketBias,
          biasConfidence: cached.biasConfidence,
          fundamentalScore: cached.fundamentalScore,
          sentimentScore: cached.sentimentScore,
          futureProofScore: cached.futureProofScore,
          futureProofVerdict: cached.futureProofVerdict as FutureProofVerdict,
          futureProofPillars,
          headlineSentiments:
            (cached.headlineSentiments as unknown as HeadlineSentiment[]) ?? [],
          executiveSummary: cached.executiveSummary,
          tailwinds: (cached.tailwinds as unknown as string[]) ?? [],
          risks: (cached.risks as unknown as string[]) ?? [],
          cached: true,
          analysisMode: snapshot.analysisMode ?? "AI_HYBRID",
          analyzedAt: cached.analyzedAt.toISOString(),
          expiresAt: cached.expiresAt.toISOString(),
        };
      }
    } catch (dbErr) {
      console.warn("PostgreSQL cache lookup skipped (DB unavailable):", dbErr);
    }
  }

  // 2. Fetch live Yahoo Finance fundamentals
  const fundamentals = await fetchNormalizedFundamentals(ticker);

  // 3. Fetch live multi-query Google News RSS headlines
  const headlines = await fetchGoogleNewsHeadlines(
    fundamentals.companyName,
    fundamentals.ticker,
    fundamentals.sector,
    fundamentals.industry
  );

  // 4. Run sector-aware KPI evaluation + Gemini hybrid AI analysis
  const {
    kpis,
    deterministicScore,
    sectorProfile,
    sectorBenchmarkLabel,
    verifiedMetricsCount,
    totalMetricsCount,
  } = evaluateFundamentalKpis(fundamentals);

  const { analysis, analysisMode } = await runHybridAiAnalysis(
    fundamentals,
    headlines,
    kpis,
    deterministicScore,
    sectorProfile
  );

  const now = new Date();
  const expiresAt = new Date(now.getTime() + SIX_HOURS_MS);

  // 5. Persist 6-hour report to PostgreSQL if available
  if (prisma) {
    try {
      const snapshotPayload = {
        fiftyTwoWeekHigh: fundamentals.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: fundamentals.fiftyTwoWeekLow,
        analystTargetPrice: fundamentals.analystTargetPrice,
        profitMargin: fundamentals.profitMargin ?? null,
        priceToBook: fundamentals.priceToBook ?? null,
        missingFields: fundamentals.missingFields,
        analysisMode,
        futureProofPillars: analysis.futureProofPillars,
      };

      await prisma.analysisReport.upsert({
        where: { ticker: fundamentals.ticker },
        update: {
          companyName: fundamentals.companyName,
          exchange: fundamentals.exchange,
          currency: fundamentals.currency,
          currentPrice: fundamentals.currentPrice,
          priceChangePercent: fundamentals.priceChangePercent,
          sector: fundamentals.sector,
          industry: fundamentals.industry,
          peRatio: fundamentals.peRatio,
          forwardPe: fundamentals.forwardPe,
          roe: fundamentals.roe,
          debtToEquity: fundamentals.debtToEquity,
          revenueGrowth: fundamentals.revenueGrowth,
          operatingMargin: fundamentals.operatingMargin,
          freeCashFlow: fundamentals.freeCashFlow,
          marketCap: fundamentals.marketCap,
          marketBias: analysis.marketBias,
          biasConfidence: analysis.biasConfidence,
          fundamentalScore: analysis.fundamentalScore,
          sentimentScore: analysis.sentimentScore,
          futureProofScore: analysis.futureProofScore,
          futureProofVerdict: analysis.futureProofVerdict,
          executiveSummary: analysis.executiveSummary,
          headlineSentiments:
            analysis.headlineSentiments as unknown as Prisma.InputJsonValue,
          tailwinds: analysis.tailwinds as unknown as Prisma.InputJsonValue,
          risks: analysis.risks as unknown as Prisma.InputJsonValue,
          rawSnapshot: snapshotPayload as unknown as Prisma.InputJsonValue,
          analyzedAt: now,
          expiresAt,
        },
        create: {
          ticker: fundamentals.ticker,
          companyName: fundamentals.companyName,
          exchange: fundamentals.exchange,
          currency: fundamentals.currency,
          currentPrice: fundamentals.currentPrice,
          priceChangePercent: fundamentals.priceChangePercent,
          sector: fundamentals.sector,
          industry: fundamentals.industry,
          peRatio: fundamentals.peRatio,
          forwardPe: fundamentals.forwardPe,
          roe: fundamentals.roe,
          debtToEquity: fundamentals.debtToEquity,
          revenueGrowth: fundamentals.revenueGrowth,
          operatingMargin: fundamentals.operatingMargin,
          freeCashFlow: fundamentals.freeCashFlow,
          marketCap: fundamentals.marketCap,
          marketBias: analysis.marketBias,
          biasConfidence: analysis.biasConfidence,
          fundamentalScore: analysis.fundamentalScore,
          sentimentScore: analysis.sentimentScore,
          futureProofScore: analysis.futureProofScore,
          futureProofVerdict: analysis.futureProofVerdict,
          executiveSummary: analysis.executiveSummary,
          headlineSentiments:
            analysis.headlineSentiments as unknown as Prisma.InputJsonValue,
          tailwinds: analysis.tailwinds as unknown as Prisma.InputJsonValue,
          risks: analysis.risks as unknown as Prisma.InputJsonValue,
          rawSnapshot: snapshotPayload as unknown as Prisma.InputJsonValue,
          analyzedAt: now,
          expiresAt,
        },
      });
    } catch (dbErr) {
      console.warn("PostgreSQL cache write skipped (DB unavailable):", dbErr);
    }
  }

  return {
    ticker: fundamentals.ticker,
    companyName: fundamentals.companyName,
    exchange: fundamentals.exchange,
    currency: fundamentals.currency,
    currentPrice: fundamentals.currentPrice,
    priceChangePercent: fundamentals.priceChangePercent,
    marketCap: fundamentals.marketCap,
    sector: fundamentals.sector,
    industry: fundamentals.industry,
    sectorProfile,
    sectorBenchmarkLabel,
    verifiedMetricsCount,
    totalMetricsCount,
    peRatio: fundamentals.peRatio,
    forwardPe: fundamentals.forwardPe,
    roe: fundamentals.roe,
    debtToEquity: fundamentals.debtToEquity,
    revenueGrowth: fundamentals.revenueGrowth,
    operatingMargin: fundamentals.operatingMargin,
    freeCashFlow: fundamentals.freeCashFlow,
    fiftyTwoWeekHigh: fundamentals.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: fundamentals.fiftyTwoWeekLow,
    analystTargetPrice: fundamentals.analystTargetPrice,
    kpis,
    missingFields: fundamentals.missingFields,
    ...analysis,
    cached: false,
    analysisMode,
    analyzedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  const ticker = sanitizeTicker(request.nextUrl.searchParams.get("ticker"));
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "true";

  if (!ticker) {
    return NextResponse.json(
      {
        error:
          "Please provide a valid stock ticker symbol (e.g., NVDA, AAPL, TCS.NS, RELIANCE.NS).",
      },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeTicker(ticker, forceRefresh);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TickerNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("Error in GET /api/analyze:", err);
    return NextResponse.json(
      {
        error:
          "Unable to complete stock analysis right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const ticker = sanitizeTicker(body.ticker);
  const forceRefresh = body.forceRefresh === true;

  if (!ticker) {
    return NextResponse.json(
      {
        error:
          "Please provide a valid stock ticker symbol (e.g., NVDA, AAPL, TCS.NS, RELIANCE.NS).",
      },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeTicker(ticker, forceRefresh);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TickerNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("Error in POST /api/analyze:", err);
    return NextResponse.json(
      {
        error:
          "Unable to complete stock analysis right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
