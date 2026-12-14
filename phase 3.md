Upgrade the analytical precision and data accuracy of EquityPulse AI (`src/lib/market-data.ts` and `src/lib/analytics.ts`) without breaking the existing Editorial Ivory & Obsidian UI or API response contracts.

Implement these 4 concrete accuracy improvements:

### 1. Sector-Aware Fundamental Normalization (`src/lib/analytics.ts`)
- Read the company's `sector` and `industry` from `yahoo-finance2` (`assetProfile` / `summaryProfile`).
- Apply **sector-calibrated benchmark thresholds** instead of static global rules:
  - **Financial Services / Banks (e.g., HDFCBANK.NS):** Do NOT penalize high Debt-to-Equity (banks operate on leverage); weight ROE, Net Profit Margin, Revenue/Interest Growth, and Price-to-Book / Trailing P/E more heavily.
  - **Technology / Software (e.g., TCS.NS, NVDA, MSFT):** Enforce stricter ROE (`>18%` healthy) and Operating Margin (`>20%` healthy) thresholds, while allowing higher Trailing P/E (`up to 35x` moderate) when Revenue Growth exceeds `12%`.
  - **Capital-Intensive / Industrials / Energy / Auto (e.g., RELIANCE.NS, TATAMOTORS.NS):** Allow moderate Debt-to-Equity (`up to 1.2` healthy) and evaluate Free Cash Flow + Operating Margin stability.
- **Dynamic Missing-Data Re-Weighting:** If a specific financial field (such as `freeCashflow` or `debtToEquity`) is `null` or `undefined` from Yahoo Finance, exclude it from the denominator and proportionally redistribute its weight across the available metrics rather than treating it as zero.
- **Unit Sanity Checks:** Ensure percentage metrics (`roe`, `revenueGrowth`, `operatingMargins`) are consistently normalized (converting `0.24` → `24.0%` safely without double-multiplying).

### 2. Multi-Query News Pipeline & Recency Weighting (`src/lib/market-data.ts`)
- Replace the single RSS query with **two targeted Google News RSS queries** executed in parallel:
  1. **Company-Specific Query:** `"{companyName}" OR "{cleanTicker}" (earnings OR revenue OR profit OR expansion OR regulatory OR lawsuit)`
  2. **Industry & Future Demand Query:** `"{industry}" OR "{sector}" (demand OR growth OR disruption OR AI OR regulation) {region}` (using `India` for `.NS` tickers and `global` for US tickers).
- **Deduplication & Noise Filtering:** Deduplicate articles by normalized title similarity, filter out generic listicle spam ("stocks to buy today", "penny stocks"), and keep the top 15 most relevant articles.
- **Time-Decay Weighting:** Pass each article's age (`hours/days ago`) to the analytics engine so headlines from the last 7 days carry `2x` more sentiment weight than older headlines.

### 3. Multi-Pillar Sub-Scoring for "Future-Proof Demand" (`src/lib/analytics.ts`)
- Update the Gemini structured JSON prompt (`gemini-2.5-flash` / `gemini-3.5-flash`) so it cannot output an arbitrary `futureProofScore`.
- Require Gemini to evaluate and return **4 explicit sub-scores (0–100 each)** grounded strictly in the provided fundamentals and news headlines:
  1. `secularDemandScore`: Is core product/service demand growing over a 5–10 year horizon?
  2. `competitiveMoatScore`: Pricing power, high ROE, and switching costs evidenced by margins and market position.
  3. `disruptionResilienceScore`: Resistance to AI, technological obsolescence, or commodity cyclicality.
  4. `regulatoryHealthScore`: Absence of severe antitrust, tariff, or compliance headwinds in recent news.
- Compute `futureProofScore` deterministically in TypeScript as the weighted average of those 4 sub-scores (`0.35 * secularDemand + 0.25 * competitiveMoat + 0.25 * disruptionResilience + 0.15 * regulatoryHealth`), and display these 4 sub-pillars inside the Future-Proof / Secular Demand panel.

### 4. Expose Data Quality & Sector Calibration in the UI
- Display a compact **"Sector Benchmark Applied: [Sector]"** badge and a **"Data Completeness: X/6 Metrics Verified"** indicator inside `FundamentalGrid.tsx` so users and reviewers can see how the score was calibrated.
- Clear old cached records (`prisma.analysisReport.deleteMany({})`) so all new searches use the upgraded engine.

Verify `npx tsc --noEmit` and `npm run build` pass with 0 errors.




and the PHASE 3


Implement Phase 3 of EquityPulse AI — adding Peer Stock Comparison, an interactive Scoring Formula Audit modal, and One-Click PDF Research Report Export while preserving the existing Editorial Ivory & Obsidian UI and backend scoring logic.

### 1. Side-by-Side Peer Comparison Page (`/compare` + Navbar Link)
- Add a **"Compare Peers"** navigation link in `TopNavbar.tsx`.
- Build `/src/app/compare/page.tsx` allowing users to select or type two stock tickers side-by-side (with quick preset pairs like `TCS.NS vs INFY.NS`, `RELIANCE.NS vs HDFCBANK.NS`, `NVDA vs MSFT`).
- Fetch both analyses in parallel via `/api/analyze`.
- Render:
  1. **Head-to-Head Verdict Cards:** Side-by-side Market Bias badge, Future-Proof Demand score, and composite winner highlight.
  2. **Recharts Multi-Axis Radar Chart:** Overlaying both stocks across 5 normalized dimensions (`Fundamental Health`, `News Sentiment`, `Secular Demand`, `Competitive Moat`, `Disruption Resilience`).
  3. **Metric-by-Metric Comparison Table:** Comparing all 6 fundamental KPIs + 4 Future-Proof sub-scores with green highlights on whichever company leads each metric.

### 2. Interactive "Audit Scoring Formula" Modal (`FormulaAuditModal.tsx`)
- Add a subtle **"Audit Formula"** button inside the Hero Verdict Bento card.
- Clicking it opens a clean, institutional modal explaining the exact mathematical model for the active stock:
  - Shows the sector-calibrated weights applied to each fundamental KPI, the exact points earned per metric, and any dynamic re-weighting applied for missing fields.
  - Shows the Hybrid Market Bias equation (`0.60 × Fundamental Score + 0.40 × Normalized News Sentiment`) and the 4-pillar Future-Proof weighted equation (`0.35 × Secular Demand + 0.25 × Competitive Moat + 0.25 × Disruption Resilience + 0.15 × Regulatory Health`) with the stock's actual numbers plugged in.

### 3. One-Click PDF Research Brief Export
- Add an **"Export PDF"** button next to the Watchlist button in `HeroVerdictBanner.tsx`.
- Configure clean `@media print` CSS rules in `globals.css` (and trigger `window.print()`) so clicking Export hides navigation bars, search inputs, and interactive buttons, formatting the Company Verdict, Fundamental KPI table, 4-Pillar Future-Proof breakdown, Executive Thesis, and Top 6 News Sentiments onto clean A4 pages with an institutional report header and timestamp.

Verify `npx tsc --noEmit` and `npm run build` pass with 0 errors.