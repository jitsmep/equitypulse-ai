Redesign the entire UI and visual design system of EquityPulse AI so it looks like a flagship modern fintech product (inspired by Perplexity Finance, Linear, and Stripe) rather than a generic dark-mode template. Do NOT break or alter any existing API routes, Prisma logic, or scoring calculations.

### 1. Aesthetic Direction & Theme System
- **Default to a Crisp "Editorial Ivory & Obsidian" Light Theme** with a working **Light / Dark Mode toggle** in the top navigation bar (persisted in `localStorage`).
- **Light Mode Palette:** Warm alabaster canvas (`#F8F9FA`), pure white elevated cards (`#FFFFFF`) with subtle hairline borders (`1px solid #E5E7EB`) and soft diffused shadows (`0 4px 20px -2px rgba(15, 23, 42, 0.05)`), deep obsidian ink (`#0F172A`), emerald (`#059669`) for Buy-Side, and crimson (`#DC2626`) for Sell-Side.
- **Refined Dark Mode Palette (when toggled):** Deep carbon (`#09090B`), layered zinc surfaces (`#121215`) with subtle top-edge inner highlights (`border-white/10`), and ambient radial spotlight gradients behind the hero verdict card.

### 2. Typography & Visual Hierarchy
- Configure `next/font/google` in `layout.tsx` with three distinct font roles:
  - **Display / Headings:** `Plus Jakarta Sans` (tight tracking `-0.02em`, bold weights) for company names and section headers.
  - **Body UI:** `Inter` for clean readability.
  - **Financial Numbers & Tickers:** `JetBrains Mono` with `tabular-nums` so prices, percentages, and scores align with institutional precision.

### 3. Component-by-Component Visual Upgrades
- **Sticky Glassmorphic Top Navbar:** Brand mark (`EquityPulse AI`), centered pill-shaped command search bar (`Cmd/Ctrl + K` shortcut support) with instant dropdown suggestions, Watchlist drawer trigger, and Light/Dark theme switch.
- **Bento-Grid Hero Verdict Section:**
  - Replace the flat banner with an asymmetric **3-column Bento Grid**:
    1. **Company & Market Bias Card (Left, 5 cols):** Company name, exchange badge (`NSE` / `NASDAQ`), live price in large tabular mono font, and a tactile pill badge for **BUY-SIDE ACCUMULATION** or **SELL-SIDE DISTRIBUTION** with an animated confidence progress bar.
    2. **Future-Proof Demand Radial Ring (Center, 3 cols):** Smooth circular radial progress ring (`0–100`) with status pill (`Highly Future-Proof` / `Moderate` / `Disruption Risk`).
    3. **Composite Signal Breakdown (Right, 4 cols):** Clean horizontal progress bars comparing Fundamental Health, News Sentiment, and Secular Tailwinds.
- **Interactive Fundamental KPI Cards (6-Card Grid):**
  - Each KPI card (`Revenue Growth`, `ROE`, `Debt/Equity`, `Operating Margin`, `Trailing P/E`, `Free Cash Flow`) gets a subtle tinted top accent border matching its status (`Healthy` / `Moderate` / `Weak`), clean micro-sparkline or benchmark bar showing where the number sits against healthy thresholds, and hover elevation.
- **Editorial Executive Thesis & Tailwinds/Risks Split:**
  - Style the executive summary like an institutional research note with a subtle left accent bar, followed by two clean high-contrast columns: **Secular Tailwinds** (emerald subtle tint cards) vs. **Structural Risks** (amber/rose subtle tint cards).
- **Curated News Sentiment Cards:**
  - Upgrade the news list into a sleek 2-column grid of editorial cards with source badge, relative timestamp (`2h ago`), sentiment pill, and clean hover transitions.
- **Smooth Entrance Transitions:** Add subtle staggered fade-in animations (`transition-all duration-300`) when search results load, plus refined shimmer skeletons.

Verify `npx tsc --noEmit` and `npm run build` pass with 0 errors.