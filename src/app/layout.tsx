import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { getMetrikData } from "@/lib/metrik/data";
import { Shell } from "@/components/shell";
export const metadata: Metadata = { title: "Metrik | AI Customer Brain", description: "Customer value and profitability intelligence" };
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { meta } = await getMetrikData();
  return <html lang="en" className={GeistSans.className}><body><Shell meta={meta}>{children}</Shell></body></html>;
}