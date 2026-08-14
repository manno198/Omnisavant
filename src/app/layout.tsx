import type { Metadata } from "next";
import { Work_Sans } from "next/font/google";
import "./globals.css";

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-work-sans",
});

export const metadata: Metadata = {
  title: "Demo Script Builder – Omnisavant",
  description:
    "Turn scraped documentation into structured, editable AI agent demo scripts. Review, reorder, and step through your script before it goes live.",
  keywords: ["demo script", "AI agent", "sales demo", "B2B", "product demo builder"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={workSans.variable}>
      <body>{children}</body>
    </html>
  );
}
