import type { MetadataRoute } from "next";

import { getPostSlugs, getPostBySlug, getAllPosts } from "../src/lib/posts";
import { getPortfolioSlugs, getPortfolioBySlug } from "../src/lib/portfolio";
import { buildSitemap } from "../src/lib/sitemap";
import { getAllTags } from "../src/lib/tags";

import { groupByMonth, monthHref } from "../src/lib/month-archive";
import { site } from "../src/lib/site";
import { getDailyCatalog } from "../src/lib/daily";

export const dynamic = "force-static";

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
    { url: `${site.url}/games/` },
    ...games.map(({ date }) => ({
      url: `${site.url}/games/${date}/`,
      images: [`${site.url}/games/${date}/art/share.jpg`],
    })),
  ];
}
