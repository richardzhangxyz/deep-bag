/** Court backdrops. All original pixel art, drawn in components/court/pixel/themes.ts. */
export const COURTS = [
  { id: "rooftop", label: "City Rooftop" },
  { id: "park", label: "Sunny Park" },
  { id: "gym", label: "School Gym" },
  { id: "beach", label: "Sunset Beach" },
  { id: "snow", label: "Snow Peak" },
  { id: "desert", label: "Red Canyon" },
  { id: "jungle", label: "Jungle Temple" },
  { id: "cave", label: "Crystal Cave" },
  { id: "underwater", label: "Sea Dome" },
  { id: "volcano", label: "Volcano" },
  { id: "neon", label: "Neon Arcade" },
  { id: "space", label: "Moon Base" },
] as const;

export type CourtId = (typeof COURTS)[number]["id"];
export type CourtSetting = CourtId | "random";

export function isCourt(x: unknown): x is CourtId {
  return COURTS.some((c) => c.id === x);
}

export function courtLabel(id: string): string {
  return COURTS.find((c) => c.id === id)?.label ?? "Random";
}
