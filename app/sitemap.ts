import type { MetadataRoute } from "next";
import fs from "node:fs/promises";
import path from "node:path";

import { getPostSlugs, getPostBySlug, getAllPosts } from "../src/lib/posts";
import { getPortfolioSlugs, getPortfolioBySlug } from "../src/lib/portfolio";
import { buildSitemap } from "../src/lib/sitemap";
import { getAllTags } from "../src/lib/tags";

import { groupByMonth, monthHref } from "../src/lib/month-archive";
import { site } from "../src/lib/site";
import { getDailyCatalog } from "../src/lib/daily";

export const dynamic = "force-static";

// The optional watch page owns its VideoObject. A film is part of a
// project. Its URL belongs in the sitemap and the catalog keeps one entry.
async function filmEntry(date: string, modified: string): Promise<MetadataRoute.Sitemap> {
  const root = path.join(process.cwd(), "public", "daily", date);
  const html = await fs.readFile(path.join(root, "film", "index.html"), "utf8").catch(error => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (html === null) return [];

  const data = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const page = data && JSON.parse(data[1]);
  const movie = page?.mainEntity;
  const base = `${site.url}/daily/${date}/`;
  const url = base + "film/";
  const duration = /^PT(?:(\d+)M)?(\d+)S$/.exec(movie?.duration);
  const seconds = duration && 60 * Number(duration[1] || 0) + Number(duration[2]);
  if (page?.url !== url || movie?.["@type"] !== "VideoObject" || movie.url !== url ||
      !movie.contentUrl?.startsWith(base + "art/") || !movie.thumbnailUrl?.startsWith(base + "art/") ||
      !movie.name || !movie.description || !seconds || seconds > 28800 || !Number.isFinite(Date.parse(movie.uploadDate))) {
    throw new Error(`Check the daily film metadata for ${date}`);
  }
  // Next.js emits sitemap video fields directly into the XML text.
  const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return [{
    url, lastModified: new Date(modified),
    videos: [{
      title: xml(movie.name),
      description: xml(movie.description),
      thumbnail_loc: xml(movie.thumbnailUrl),
      content_loc: xml(movie.contentUrl),
      duration: seconds,
      publication_date: movie.uploadDate,
    }],
  }];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const postSlugs = await getPostSlugs();
  const portfolioSlugs = await getPortfolioSlugs();
  const tags = await getAllTags();

  const posts = await Promise.all(
    postSlugs.map(async (slug) => {
      const post = await getPostBySlug(slug);
      return {
        slug,
        date: post?.date || "",
      };
    })
  );

  const portfolio = await Promise.all(
    portfolioSlugs.map(async (slug) => {
      const item = await getPortfolioBySlug(slug);
      return {
        slug,
        date: item?.date || "",
      };
    })
  );

  const { projects, modified } = await getDailyCatalog();
  const daily = projects.filter(project => project.section === "daily");
  const games = projects.filter(project => project.section === "games");
  const films = await Promise.all(daily.map(({ date, modified }) => filmEntry(date, modified)));
  return [
    ...buildSitemap({ posts, portfolio, tags }),
    { url: `${site.url}/archive/month/` },
    ...groupByMonth(await getAllPosts()).map(g => ({ url: `${site.url}${monthHref(g.month)}` })),
    { url: `${site.url}/daily/`, lastModified: modified },
    ...daily.map(({ date, modified }) => ({
      url: `${site.url}/daily/${date}/`,
      lastModified: new Date(modified),
      images: [`${site.url}/daily/${date}/art/share.jpg`],
    })),
    ...films.flat(),
    { url: `${site.url}/games/` },
    ...games.map(({ date }) => ({
      url: `${site.url}/games/${date}/`,
      images: [`${site.url}/games/${date}/art/share.jpg`],
    })),
  ];
}
