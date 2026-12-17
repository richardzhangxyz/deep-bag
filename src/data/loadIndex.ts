import { readFileSync } from "node:fs";
import path from "node:path";
import { Bank, type DataIndex } from "./bank";

export const DATA_VERSION = "2026.1";

export function indexPath(version = DATA_VERSION): string {
  return path.join(process.cwd(), "data", "index", `deepbag-${version}.json`);
}

export function loadIndex(version = DATA_VERSION): DataIndex {
  return JSON.parse(readFileSync(indexPath(version), "utf8")) as DataIndex;
}

let cached: Bank | null = null;
export function loadBank(version = DATA_VERSION): Bank {
  if (!cached) cached = new Bank(loadIndex(version));
  return cached;
}
