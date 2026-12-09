import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EquityPulse AI | Fundamental & News-Sentiment Market Bias Analyzer",
  description:
    "Institutional-grade fundamental health, live Google News sentiment polarity, and long-term secular demand forecasting for US and Indian NSE equities.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0B0F19] text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
