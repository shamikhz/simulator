import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://whatiflab.app";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "What If Lab — Interactive Life Decision Simulator",
    template: "%s | What If Lab",
  },
  description:
    "Explore possibilities, compare outcomes, and make more informed career, money, and business decisions with 18 transparent deterministic simulators.",
  applicationName: "What If Lab",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "What If Lab",
    title: "What If Lab — Before You Decide, See What Could Happen.",
    description:
      "Interactive decision simulation platform for career moves, personal finance, and business scenarios.",
  },
  twitter: {
    card: "summary_large_image",
    title: "What If Lab — Life Decision Simulator",
    description:
      "Model variables, compare Conservative/Moderate/Optimistic scenarios, and inspect trade-offs before you decide.",
  },
};

export const viewport = {
  themeColor: "#e4ece9",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          style={{ backgroundColor: "var(--accent-primary)" }}
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <Navbar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
