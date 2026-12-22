import type { Metadata } from "next";
import StatsClient from "@/components/StatsClient";

export const metadata: Metadata = { title: "Stats · Deep Bag", robots: { index: false, follow: false } };

export default function StatsPage() {
  return <StatsClient />;
}
