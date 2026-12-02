import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { FiBarChart2 } from "react-icons/fi";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });

export const metadata: Metadata = { title: "BudgetTrack" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <head>
        {/* Headings use Google Sans; falls back to Poppins if it is unavailable */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;700&display=swap" />
      </head>
      <body>
        <header className="topbar">
          <b><FiBarChart2 /> BudgetTrack</b>
          <span className="spacer" />
          <span className="pill">Currency: XAF</span>
        </header>
        {children}
      </body>
    </html>
  );
}
