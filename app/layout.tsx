import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap"
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap"
});

export const metadata: Metadata = {
  title: "Orbit — your people, your place",
  description: "A calm, modern social space for the people and stories you care about."
};

const themeInitScript = `(() => {
  try {
    const mode = window.localStorage.getItem("orbit-theme-mode");
    const legacy = window.localStorage.getItem("orbit-theme");
    const resolvedMode = mode === "dark" || mode === "light" || mode === "system" ? mode : (legacy === "dark" || legacy === "light" ? legacy : "system");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const active = resolvedMode === "system" ? (prefersDark ? "dark" : "light") : resolvedMode;
    document.documentElement.dataset.theme = active;
    document.documentElement.dataset.themeMode = resolvedMode;
  } catch {}
})();`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
