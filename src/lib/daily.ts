import fs from "node:fs/promises";
import path from "node:path";

type DailySite = {
  date: string;
  title: string;
  description: string;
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
    if (entry.date + ".json" !== file || !entry.title || !entry.description ||
        !Number.isFinite(Date.parse(entry.modified))) {
      throw new Error(`Invalid daily project: ${file}`);
    }
    return entry;
  }));
}
