import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cheapest Flights",
  description: "Searches flexible dates, nearby airports and self-transfer routes at once to find the cheapest way to fly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
