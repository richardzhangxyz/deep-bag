export type PassType = "chest" | "bounce" | "behindBack" | "noLook";

export interface Tier {
  label: "Solid" | "Hooper" | "Deep cut" | "Legendary";
  pass: PassType;
  min: number;
  max: number;
}

export const TIERS: Tier[] = [
  { label: "Solid", pass: "chest", min: 10, max: 34 },
  { label: "Hooper", pass: "bounce", min: 35, max: 59 },
  { label: "Deep cut", pass: "behindBack", min: 60, max: 84 },
  { label: "Legendary", pass: "noLook", min: 85, max: 100 },
];

export function tierFor(points: number): Tier {
  return TIERS.find((t) => points >= t.min && points <= t.max) ?? TIERS[0];
}

export const PASS_LABEL: Record<PassType, string> = {
  chest: "Chest pass",
  bounce: "Bounce pass",
  behindBack: "Behind the back",
  noLook: "No-look dime",
};
