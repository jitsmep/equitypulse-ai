Build a full-stack Next.js (App Router) + TypeScript + Tailwind CSS web application called "EquityPulse AI" — a Fundamental and News-Sentiment Market Bias Analyzer with Long-Term Sector Demand Forecasting.

### Core Objective
When a user enters a stock ticker symbol (supporting both US stocks like AAPL, NVDA, TSLA and Indian NSE stocks like RELIANCE.NS, TCS.NS, HDFCBANK.NS), the app fetches real-time fundamental metrics and live Google News headlines, runs a hybrid deterministic + AI analytical pipeline, and displays:
1. Whether the stock currently exhibits **Buy-Side Bias (Accumulation)** or **Sell-Side Bias (Distribution)**.
2. Core **Fundamental Health Metrics** & score.
3. **Live News Sentiment Breakdown** with individual headline polarity tags.
4. A **Future-Proof Demand Rating (0–100)** evaluating long-term sector tailwinds, disruption risks, and growth durability.

---

### Tech Stack & Architecture
- **Frontend:** Next.js 14+ (App Router), TypeScript, Tailwind CSS, Lucide Icons, and Recharts for visual gauges/charts.
- **Database:** PostgreSQL with Prisma ORM (configure schema for `AnalysisReport` and `WatchlistItem` so searched tickers are cached for 6 hours to avoid redundant API calls).
- **Data Ingestion (No paid keys required for core data):**
  - Use the `yahoo-finance2` npm package inside a Next.js Server API route (`/api/analyze`) to fetch company profile, current price, P/E ratio, Forward P/E, ROE, Debt-to-Equity, Revenue Growth, Operating Margin, and Free Cash Flow.
  - Fetch recent company & sector news by parsing the public **Google News RSS feed** (`https://news.google.com/rss/search?q={companyName}+stock+OR+sector&hl=en-IN&gl=IN&ceid=IN:en`) using `rss-parser`.
- **AI / NLP Analysis Layer:**
  - Use the `@google/generative-ai` SDK (`gemini-2.5-flash`) via `process.env.GEMINI_API_KEY` with **Structured JSON Output** (`responseMimeType: "application/json"`).
  - Pass the normalized fundamental metrics + the top 12 recent Google News headlines/snippets into Gemini to return:
    - `marketBias`: `"BUY_SIDE"` | `"SELL_SIDE"` | `"NEUTRAL"`
    - `biasConfidence`: number (0–100)
    - `fundamentalScore`: number (0–100)
    - `sentimentScore`: number (-100 to +100)
    - `futureProofScore`: number (0–100)
    - `futureProofVerdict`: `"HIGHLY_FUTURE_PROOF"` | `"MODERATE_ADAPTATION_NEEDED"` | `"HIGH_DISRUPTION_RISK"`
    - `headlineSentiments`: array of `{ title, source, pubDate, link, sentiment: "BULLISH" | "BEARISH" | "NEUTRAL", impactReason }`
    - `executiveSummary`: 3–4 sentence plain-English breakdown explaining the Buy-Side/Sell-Side thesis and long-term demand outlook.
    - `tailwinds`: array of 3 key future demand drivers.
    - `risks`: array of 3 key structural/fundamental risks.

---

### UI / UX Requirements
Build a clean, dark-mode institutional research dashboard (`#0B0F19` background, crisp slate cards, emerald green for Buy-Side, rose red for Sell-Side):
1. **Top Search Bar + Quick Ticker Chips:** Instant search input with example pills (`TCS.NS`, `RELIANCE.NS`, `NVDA`, `MSFT`) and loading skeleton states while data fetches.
2. **Hero Verdict Banner:** Displays Company Name, Ticker, Current Price, a bold **BUY-SIDE / SELL-SIDE BIAS** badge with confidence meter, and the **Future-Proof Demand Score** gauge.
3. **Fundamental Metrics Grid:** 6 clean KPI cards (Revenue Growth, ROE, Debt/Equity, Operating Margin, Trailing P/E, Free Cash Flow) with color-coded health indicators (Healthy / Moderate / Weak).
4. **Future-Proof & Secular Demand Panel:** Side-by-side cards showing **Long-Term Tailwinds** vs. **Structural Risks** + the executive summary.
5. **News Sentiment Feed:** Scrollable list of the analyzed Google News articles showing each headline, publication date, clickable source link, and a `BULLISH` / `BEARISH` / `NEUTRAL` pill with a 1-line impact note.
6. **Educational Disclaimer Footer:** Clear note stating this is an academic decision-support & NLP analytics tool, not financial advice.

---

### Step-by-Step Execution Instructions
1. Initialize the project structure, install `yahoo-finance2`, `rss-parser`, `@google/generative-ai`, `lucide-react`, `recharts`, and Prisma.
2. Create `.env.example` with `DATABASE_URL` and `GEMINI_API_KEY`.
3. Build the `/api/analyze` route with clean error handling (including graceful fallback if a ticker has missing balance-sheet fields).
4. Build the complete responsive dashboard UI and verify there are no TypeScript or build errors.