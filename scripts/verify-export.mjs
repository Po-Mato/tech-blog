import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { validateContent } from './validate-content.mjs';
import { normalizeTags, TAG_ALIASES } from '../src/lib/content/metadata.mjs';

const posts = await validateContent();
const read = (route) => fs.readFile(`out/${route ? route + '/' : ''}index.html`, 'utf8');
// Only inspect rendered markup, not the duplicate RSC payload in script tags.
const markup = (html) =>
  html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/dateTime=/g, 'datetime=');
const home = markup(await read(''));
assert.equal(
  (home.match(/<article\b/g) || []).length,
  Math.min(10, posts.length) + 3,
  'Home must contain 3 featured and 10 latest articles',
);
assert(home.includes(`datetime="${posts[0].date}"`), 'Latest publication must appear on home');
const latestSection = home.slice(home.indexOf('aria-labelledby="latest-heading"'));
assert.equal((latestSection.match(/<article\b/g) || []).length, Math.min(10, posts.length));
let previous = -1;
for (const post of posts.slice(0, 10)) {
  const position = latestSection.indexOf(`href="/posts/${post.slug}/"`);
  assert(position > previous, 'Home posts must be in publication order');
  previous = position;
}
const sitemap = await fs.readFile('out/sitemap.xml', 'utf8');
const games = markup(await read('games'));
const dailyDocument = await read('daily');
const daily = markup(dailyDocument);
const dailyUrl = 'https://po-mato.github.io/daily/';
assert(home.includes('href="/daily/"') && games.includes('href="/daily/"'));
assert(daily.includes(`rel="canonical" href="${dailyUrl}"`));
assert(sitemap.includes(`<loc>${dailyUrl}</loc>`));
assert(daily.includes('href="/privacy/#daily-views"') && markup(await read('privacy')).includes('id="daily-views"'));
const readSchema = (html) => {
  const match = html.match(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
  assert(match, 'Missing JSON-LD in the initial HTML');
  return JSON.parse(match[1]);
};
const collection = readSchema(dailyDocument);
assert.equal(collection['@type'], 'CollectionPage');
assert.equal(collection.url, dailyUrl);
const dailyKeyFiles = (await fs.readdir('out/daily')).filter(name => /^[0-9a-f]{32}\.txt$/.test(name));
assert(dailyKeyFiles.length, 'IndexNow verification missing under /daily/');
for (const name of dailyKeyFiles) {
  assert.equal((await fs.readFile('out/daily/' + name, 'utf8')).trim(), name.slice(0,-4));
}
const listingEntry = sitemap.split('</url>').find(entry => entry.includes(`<loc>${dailyUrl}</loc>`));
assert(listingEntry?.includes(`<lastmod>${collection.dateModified}</lastmod>`), 'Check the listing modification date');
assert.equal(collection.mainEntity['@type'], 'ItemList');
const projectLinks = [...daily.matchAll(/href="(\/(?:games|daily)\/\d{4}-\d{2}-\d{2}\/)"/g)]
  .map(match => new URL(match[1], dailyUrl).href);
assert.equal(collection.mainEntity.numberOfItems, projectLinks.length);
if (projectLinks.length) {
  assert(daily.includes(`property="og:image" content="${projectLinks[0]}art/share.jpg"`));
  assert(Number.isFinite(Date.parse(collection.dateModified)));
}
assert.equal(new Set(projectLinks).size, projectLinks.length);
assert.deepEqual(collection.mainEntity.itemListElement.map(({position, url}) => [position, url]),
  projectLinks.map((url, i) => [i + 1, url]), 'Structured project list must follow the order shown on screen');
assert(!/noindex/i.test(daily));
const checkTrail = (html, url, title) => {
  const doc = readSchema(html);
  const page = (doc['@graph'] || [doc]).find(row => row.url === url && row.breadcrumb);
  assert(page, url + ' missing search path');
  assert.equal(page.breadcrumb['@type'], 'BreadcrumbList');
  assert.deepEqual(page.breadcrumb.itemListElement.map(({position, name, item}) => [position, name, item]),
    [[1, '일일 프로젝트', dailyUrl], [2, title, url]]);
  assert(collection.mainEntity.itemListElement.some(item => item.url === url && item.name === title));
  assert(/<a\b[^>]*href="(?:https:\/\/po-mato\.github\.io)?\/daily\/"/.test(markup(html)));
  assert(!/noindex/i.test(markup(html)));
};
const publicCounter = await fs.readFile('src/lib/daily-views.js','utf8');
const checkCounter = async (route) => {
  const key = route.replace('/', '-');
  const badge = `data-daily-work="${key}"`;
  assert.equal(daily.split(badge).length, 2, key + ': expected one counter on the project list');
  const html = await read(route);
  assert.equal(html.split(badge).length, 2, key + ': expected one counter on the work');
  assert(html.includes('startDetailViews()') && html.includes('/privacy/#daily-views'));
  assert.equal(await fs.readFile(`out/${route}/views.js`, 'utf8'), publicCounter);
};
for (const file of await fs.readdir('content/daily')) {
  if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(file)) continue;
  const { date, title, modified } = JSON.parse(await fs.readFile(`content/daily/${file}`, 'utf8'));
  const url = `${dailyUrl}${date}/`;
  assert.equal(date, file.slice(0, 10));
  assert(daily.includes(`href="/daily/${date}/"`) && daily.includes(title));
  assert(daily.includes(`datetime="${modified}"`), 'Missing data timestamp on the project card');
  assert(Date.parse(collection.dateModified) >= Date.parse(modified), 'Stale listing date');
  await checkCounter(`daily/${date}`);
  const standalone = await read(`daily/${date}`);
  checkTrail(standalone, url, title);
  assert(standalone.includes(`rel="canonical" href="${url}"`));
  assert(standalone.includes(title) && !/noindex/i.test(standalone));
  assert(standalone.includes(`"dateModified":"${modified}"`));
  assert(sitemap.includes(`<loc>${url}</loc>`));
  assert(sitemap.includes(`<image:loc>${url}art/share.jpg</image:loc>`));
  await fs.access(`out/daily/${date}/art/share.jpg`);
  const watchPage = await fs.stat(`public/daily/${date}/film/index.html`).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (watchPage?.isFile()) {
    const film = await read(`daily/${date}/film`);
    const page = readSchema(film);
    const movie = page.mainEntity;
    assert.equal(page.url, url + 'film/');
    assert(standalone.includes('href="film/"') && film.includes('rel="canonical" href="' + page.url + '"'));
    assert.equal(movie['@type'], 'VideoObject');
    assert.equal(movie.url, page.url);
    assert(film.includes('<video ') && film.includes('controls') && !/noindex/i.test(film));
    const entry = sitemap.split('</url>').find(item => item.includes(`<loc>${page.url}</loc>`));
    assert(entry && entry.includes('<video:video>'));
    for (const [field, asset] of [['content_loc', movie.contentUrl], ['thumbnail_loc', movie.thumbnailUrl]]) {
      assert(asset.startsWith(url + 'art/'));
      assert(entry.includes(`<video:${field}>${asset}</video:${field}>`));
      await fs.access('out' + new URL(asset).pathname);
    }
    for (const clip of movie.hasPart ?? []) {
      assert.equal(clip.url, page.url + '?t=' + clip.startOffset);
      assert(film.includes(`href="?t=${clip.startOffset}"`));
    }
  }
}
assert(sitemap.includes('<loc>https://po-mato.github.io/games/</loc>'));
for (const file of await fs.readdir('content/games')) {
  if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(file)) continue;
  const date = file.slice(0, 10);
  const route = `games/${date}`;
  assert(games.includes(`href="/${route}/"`), `${date}: game missing from catalog`);
  await fs.access(`out/${route}/index.html`);
  const game = JSON.parse(await fs.readFile(`content/games/${file}`, 'utf8'));
  if (game.type !== 'standalone') continue;
  await checkCounter(route);
  assert(daily.includes(`href="/${route}/"`), `${date}: missing from daily projects`);
  assert.equal(game.date, date);
  const url = `https://po-mato.github.io/${route}/`;
  const gameDocument = await read(route);
  checkTrail(gameDocument, url, game.title);
  const html = markup(gameDocument);
  assert(html.includes(`rel="canonical" href="${url}"`), `${date}: game canonical missing`);
  assert(html.includes(game.title), `${date}: game title missing`);
  assert(sitemap.includes(`<loc>${url}</loc>`), `${date}: game missing from sitemap`);
  assert(sitemap.includes(`<image:loc>${url}art/share.jpg</image:loc>`));
  await fs.access(`out/${route}/art/share.jpg`);
}
for (let page = 2; page <= Math.ceil(posts.length / 10); page++) {
  const html = markup(await read(`archive/${page}`));
  assert.equal(
    (html.match(/<article\b/g) || []).length,
    posts.slice((page - 1) * 10, page * 10).length,
  );
  for (const post of posts.slice((page - 1) * 10, page * 10))
    assert(html.includes(`/posts/${post.slug}/`));
  assert(sitemap.includes(`/archive/${page}/`));
}
for (const post of posts) {
  const html = markup(await read(`posts/${post.slug}`));
  assert(html.includes(`datetime="${post.date}"`), `${post.slug}: publication date missing`);
  const sectionIds = [...html.matchAll(/<h[23]\b[^>]*\bid="(section-[^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(sectionIds).size, sectionIds.length, `${post.slug}: duplicate section IDs`);
  const toc = html.match(/<nav aria-label="이 글의 목차"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.equal(Boolean(toc), sectionIds.length >= 2, `${post.slug}: table of contents visibility`);
  for (const id of sectionIds) {
    const href = `href="#${encodeURIComponent(id)}"`;
    assert(html.includes(href), `${post.slug}: section permalink missing`);
    if (toc) assert(toc.includes(href), `${post.slug}: section missing from table of contents`);
  }
}
for (const slug of ['agent-memory', 'agent-reliability', 'agent-development']) {
  const html = markup(await read(`series/${slug}`));
  assert(html.includes('<ol'), `${slug}: reading order missing`);
  assert(sitemap.includes(`/series/${slug}/`));
}
const tags = new Set(posts.flatMap((post) => normalizeTags(post.tags)));
for (const tag of tags) {
  const html = markup(await read(`tags/${tag.replaceAll("/", "%2F")}`));
  if (tag.includes('/')) {
    assert.equal(markup(await read(`tags/${tag}`)), html, `${tag}: GitHub Pages decoded path missing`);
  }
  const expected = posts.filter((post) => normalizeTags(post.tags).includes(tag));
  for (const post of expected)
    assert(html.includes(`/posts/${post.slug}/`), `${tag}: missing ${post.slug}`);
  assert(
    html.includes(
      `rel="canonical" href="https://po-mato.github.io/tags/${encodeURIComponent(tag)}/"`,
    ),
    `${tag}: invalid canonical`,
  );
}
for (const [alias, canonical] of Object.entries(TAG_ALIASES)) {
  if (!tags.has(canonical)) continue;
  // Filesystem segments use the raw tag name; href values are URL-encoded.
  const html = await read(`tags/${alias.replaceAll("/", "%2F")}`);
  assert(
    html.includes(
      `rel="canonical" href="https://po-mato.github.io/tags/${encodeURIComponent(canonical)}/"`,
    ),
  );
}
const index = JSON.parse(await fs.readFile('out/search-index.json', 'utf8')).docs.filter(
  (doc) => doc.type === 'post',
);
assert.equal(index.length, posts.length);
assert.equal(index[0].slug, posts[0].slug);
for (const doc of index) {
  const post = posts.find((post) => post.slug === doc.slug);
  assert.equal(doc.date, post.date);
  assert.deepEqual(doc.tags, normalizeTags(post.tags));
}
const rss = await fs.readFile('out/rss.xml', 'utf8');
assert.equal((rss.match(/<item>/g) || []).length, posts.length);
assert(
  rss.slice(rss.indexOf('<item>'), rss.indexOf('</item>')).includes(`/posts/${posts[0].slug}/`),
);
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
await fs.writeFile(
  'out/build-info.json',
  JSON.stringify(
    {
      sourceCommit,
      postCount: posts.length,
      latestPost: posts[0].slug,
      latestDate: posts[0].date,
      verifiedAt: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n',
);
console.log(
  'Export verified: home, all archive pages, all post dates, series, legacy tag canonicals, daily, games, search, RSS, sitemap.',
);
