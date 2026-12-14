import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const plusJakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-sans",
  weight: "100 900",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  variable: "--font-mono",
  weight: "100 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EquityPulse AI | Fundamental & News-Sentiment Market Bias Analyzer",
  description:
    "Institutional-grade fundamental health, live Google News sentiment polarity, and long-term secular demand forecasting for US and Indian NSE equities.",
};

const themeInitScript = `
  try {
    var saved = localStorage.getItem('equitypulse-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[#F8F9FA] text-[#0F172A] dark:bg-[#09090B] dark:text-zinc-100 font-sans transition-colors duration-300 selection:bg-emerald-500/20 selection:text-emerald-700 dark:selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
