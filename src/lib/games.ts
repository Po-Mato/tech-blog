import fs from "node:fs/promises";
import path from "node:path";

export type GameType = "quiz" | "memory" | "phaser" | "standalone";

export type QuizChoice = {
  id: string;
  label: string;
  correct: boolean;
};

export type QuizGame = {
  type: "quiz";
  question: string;
  choices: QuizChoice[];
};

export type MemoryCard = {
  id: string;
  label: string;
};

export type MemoryGame = {
  type: "memory";
  cards: MemoryCard[];
};

export type PhaserDodgerGame = {
  type: "phaser";
  template: "dodger";
  seed: number;
  // "stagePack" lets us occasionally introduce a new ruleset/stage family.
  stagePack: "classic" | "spiral" | "swarm" | "boss";
  difficulty: 1 | 2 | 3 | 4 | 5;
  theme: "neon" | "mono" | "sunset";
};

export type DailyGame = {
  date: string; // YYYY-MM-DD (KST)
  title: string;
  description?: string;
} & (QuizGame | MemoryGame | PhaserDodgerGame);

// Standalone games ship their own complete HTML at public/games/<date>/.
type StandaloneGame = {
  date: string;
  type: "standalone";
  title: string;
  description: string;
};

const gamesDirectory = path.join(process.cwd(), "content", "games");

export async function getGameDates(): Promise<string[]> {
  let files: string[] = [];
  try {
    files = await fs.readdir(gamesDirectory);
  } catch {
    return [];
  }

  return files
    .filter((f) => f.endsWith(".json") && /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .map((f) => f.replace(/\.json$/i, ""))
    .sort((a, b) => (a < b ? 1 : -1));
}

export async function getGameByDate(date: string): Promise<DailyGame | StandaloneGame | null> {
  const filePath = path.join(gamesDirectory, `${date}.json`);
  try {
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw) as DailyGame | StandaloneGame;
  } catch {
    return null;
  }
}

export async function getGameCatalog() {
  const dates = await getGameDates();
  return Promise.all(dates.map(async (date) => {
    const entry = await getGameByDate(date);
    // Older games can lack a date in the JSON. Their public route is the filename.
    return { date, standalone: entry?.type === "standalone" ? entry : null };
  }));
}
