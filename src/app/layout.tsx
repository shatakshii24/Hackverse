import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";
import { LocationProvider } from "@/lib/LocationContext";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "Isotherm OS — Urban Heat Island Analysis",
  description: "High-performance geospatial analysis for scientific data visualization. Deploy thermal intervention models with pinpoint accuracy.",
};

// Inline script: runs synchronously before first paint.
// 1. Reads localStorage for a saved preference.
// 2. Falls back to prefers-color-scheme.
// 3. Sets data-theme on <html> — no flash.
const themeScript = `(function(){try{var s=localStorage.getItem('isotherm-theme');if(s==='light'||s==='dark'){document.documentElement.setAttribute('data-theme',s);return;}var mq=window.matchMedia('(prefers-color-scheme: dark)');document.documentElement.setAttribute('data-theme',mq.matches?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

import Sidebar from "@/components/Sidebar";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Theme script MUST be first in <head> to run before any paint */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}
        style={{ background: "var(--bg)", color: "var(--text-primary)" }}
      >
        <AuthProvider>
          <LocationProvider>
            <div className="flex h-screen overflow-hidden">
              <Sidebar />
              <div className="flex-1 overflow-y-auto bg-[var(--bg)]">
                {children}
              </div>
            </div>
          </LocationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
