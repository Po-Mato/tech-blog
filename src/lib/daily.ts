import fs from "node:fs/promises";
import path from "node:path";
import { getGameCatalog } from "./games";

type DailySite = {
  date: string;
  title: string;
  description: string;
  format?: string;
  modified: string;
};

// The site for a given date has independent HTML and assets in public/daily/.
export async function getDailySites(): Promise<DailySite[]> {
  const directory = path.join(process.cwd(), "content", "daily");
  const files = (await fs.readdir(directory))
    .filter(file => /^\d{4}-\d{2}-\d{2}\.json$/.test(file))
    .sort().reverse();
  return Promise.all(files.map(async file => {
    const entry = JSON.parse(await fs.readFile(path.join(directory, file), "utf8"));
    if (entry.format !== undefined && (typeof entry.format !== "string" || !entry.format.trim())) {
      throw new Error(`Invalid daily format: ${file}`);
    }
    if (entry.date + ".json" !== file || !entry.title || !entry.description ||
        !Number.isFinite(Date.parse(entry.modified))) {
      throw new Error(`Invalid daily project: ${file}`);
    }
    return entry;
  }));
}

const kst = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export function checkedAtText({ date, modified }: DailySite) {
  const result = kst.format(new Date(modified));
  return result.startsWith(date + " ") ? result.slice(11) : result;
}

// The visible list, its social card and its sitemap entry refer to the same projects.
export async function getDailyCatalog() {
  const [sites, games] = await Promise.all([getDailySites(), getGameCatalog()]);
  const projects = [
    ...sites.map(item => ({ ...item, format: item.format?.trim() ?? "웹 도구", section: "daily" as const })),
    ...games.flatMap(({ standalone }) => standalone ? [{ ...standalone, format: "게임", section: "games" as const }] : []),
  ].sort((a, b) => b.date.localeCompare(a.date));

  // Game manifests contain a KST calendar date only. Preserve that precision.
  const changes = projects.map(item => item.section === "daily" ? item.modified : item.date);
  const toTime = (v: string) => Date.parse(v.length === 10 ? v + "T00:00:00+09:00" : v);
  const [modified] = changes.sort((a, b) => toTime(b) - toTime(a));
  return { projects, modified };
}
