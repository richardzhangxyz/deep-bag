import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/** Append-only JSON-lines log for fairness metrics and disputed answers (v1 storage). */
export interface GameLog {
  write(entry: Record<string, unknown>): void;
}

export function fileLog(dir = process.env.DEEPBAG_LOG_DIR ?? path.join(process.cwd(), "logs")): GameLog {
  mkdirSync(dir, { recursive: true });
  return {
    write(entry) {
      const day = new Date().toISOString().slice(0, 10);
      try {
        appendFileSync(path.join(dir, `deepbag-${day}.jsonl`), JSON.stringify(entry) + "\n");
      } catch (err) {
        console.error("log write failed", err);
      }
    },
  };
}

export const memoryLog = (): GameLog & { entries: Record<string, unknown>[] } => {
  const entries: Record<string, unknown>[] = [];
  return { entries, write: (e) => entries.push(e) };
};
