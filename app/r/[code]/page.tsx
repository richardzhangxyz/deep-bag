import type { Metadata } from "next";
import RoomClient from "@/components/room/RoomClient";

type Params = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { code } = await params;
  const c = code.toUpperCase();
  if (c === "NEW") return { title: "New game · Deep Bag" };
  const title = `Join my Deep Bag game · Room ${c}`;
  const description = "Tap to jump on the court. Name NBA players to pass the ball, dig for deep cuts, don't get caught holding it.";
  return {
    title,
    description,
    openGraph: { title, description, url: `/r/${c}`, images: [{ url: "/og.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  };
}

export default async function RoomPage({ params }: Params) {
  const { code } = await params;
  return <RoomClient code={code.toUpperCase() === "NEW" ? "new" : code.toUpperCase()} />;
}
