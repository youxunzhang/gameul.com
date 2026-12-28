import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const games = JSON.parse(fs.readFileSync(path.join(root, 'data', 'games.json'), 'utf8'));
const popular = JSON.parse(fs.readFileSync(path.join(root, 'data', 'collections.json'), 'utf8')).popular;
const categories = JSON.parse(fs.readFileSync(path.join(root, 'data', 'categories.json'), 'utf8'))
  .filter(category => games.some(game => game.status === 'published' && game.category === category.name));
const failures = [];
const mazeJourney = ['dad', 'cloud', 'district', 'house', 'school', 'food', 'garden'];
const requiredFields = ['id','slug','title','description','category','tags','thumbnail','gameType','gameUrl','controls','mobileSupported','sourceProvider','licenseStatus','featured','status','seoTitle','seoDescription'];
for (const field of ['id', 'slug', 'gameUrl']) {
  if (new Set(games.map(game => game[field])).size !== games.length) failures.push(`Game catalogue contains duplicate ${field} values`);
}

for (const game of games) {
  for (const field of requiredFields) if (game[field] === undefined || game[field] === '') failures.push(`${game.slug}: missing ${field}`);
  if (![true, false, null].includes(game.mobileSupported)) failures.push(`${game.slug}: mobileSupported must be true, false or null for unverified support`);
  if (game.mobileSupported === null && !game.deviceSupportText) failures.push(`${game.slug}: unverified device support needs an explanation`);
  if (game.gameType === 'external-iframe') {
    for (const field of ['embedId', 'embedUrl', 'embedWidth', 'embedHeight', 'developer', 'sourcePage']) {
      if (game[field] === undefined || game[field] === '') failures.push(`${game.slug}: missing external game field ${field}`);
    }
    const expectedReferrer = `gd_sdk_referrer_url=https://gameul.com${game.gameUrl}`;
    if (!String(game.embedUrl || '').includes(expectedReferrer)) failures.push(`${game.slug}: embed URL must use the exact Gameul game page as gd_sdk_referrer_url`);
  }
  if (game.gameType === 'external-link') {
    for (const field of ['externalUrl', 'developer', 'sourcePage']) {
      if (game[field] === undefined || game[field] === '') failures.push(`${game.slug}: missing external link field ${field}`);
    }
    if (!/^https?:\/\//.test(String(game.externalUrl || ''))) failures.push(`${game.slug}: externalUrl must use HTTP or HTTPS`);
    if (String(game.externalUrl).startsWith('http:') && game.indexable !== false) failures.push(`${game.slug}: an HTTP-only source must be reviewed before indexing`);
  }
  if (game.gameType === 'provider-iframe') {
    for (const field of ['embedUrl', 'mobileEmbedUrl']) {
      if (field === 'mobileEmbedUrl' && !game[field]) continue;
      try {
        const url = new URL(game[field]);
        if (url.protocol !== 'https:' || url.origin !== new URL(game.sourcePage).origin) failures.push(`${game.slug}: ${field} must use the source website's HTTPS origin`);
      } catch { failures.push(`${game.slug}: invalid provider ${field}`); }
    }
    const file = path.join(root, game.gameUrl.slice(1), 'index.html');
    if (fs.existsSync(file)) {
      const html = fs.readFileSync(file, 'utf8');
      if (!html.includes('data-provider-game') || !html.includes('data-load-provider-game') || !html.includes('/assets/js/provider-game.js')) failures.push(`${game.slug}: missing provider player launcher`);
      if (html.includes('data-gd-embed') || html.includes('data-game-runtime=')) failures.push(`${game.slug}: provider player must not use another game runtime`);
      if (html.includes('Gameul original')) failures.push(`${game.slug}: provider player must identify the external provider`);
    }
  }
  if (game.gameType === 'official-site-iframe') {
    for (const field of ['embedUrl', 'embedWidth', 'embedHeight', 'developer', 'sourcePage']) {
      if (game[field] === undefined || game[field] === '') failures.push(`${game.slug}: missing official iframe field ${field}`);
    }
    for (const field of ['embedUrl', 'sourcePage']) {
      let parsed;
      try { parsed = new URL(String(game[field] || '')); } catch { failures.push(`${game.slug}: ${field} must be a valid URL`); }
      if (parsed && (parsed.protocol !== 'https:' || !/(^|\.)bloxd\.io$/i.test(parsed.hostname))) failures.push(`${game.slug}: ${field} must use an official Bloxd.io HTTPS URL`);
    }
  }
  if (game.gameType === 'local-iframe') {
    const url = new URL(game.embedUrl, 'https://gameul.com');
    const file = path.join(root, url.pathname.slice(1));
    const validJourneyScene = url.pathname === '/assets/games/xiaoman-maze/index.html' && mazeJourney.includes(url.hash.slice(1));
    const validMazeExtra = game.mazeExtra === true && /^\/assets\/games\/xiaoman-maze\/[a-z0-9-]+\.html$/.test(url.pathname);
    if (url.origin !== 'https://gameul.com' || (!validJourneyScene && !validMazeExtra)) failures.push(`${game.slug}: invalid local maze scene`);
    if (!fs.existsSync(file)) failures.push(`${game.slug}: missing local maze source`);
    const page = fs.readFileSync(path.join(root, game.gameUrl.slice(1), 'index.html'), 'utf8');
    if (!page.includes('data-local-player') || !page.includes('/assets/js/local-game.js') || page.includes('/assets/js/game-runtime.js')) failures.push(`${game.slug}: local maze must use its supplied game engine`);
  }
  const page = path.join(root, game.gameUrl.replace(/^\//, ''), 'index.html');
  if (!fs.existsSync(page)) failures.push(`${game.slug}: missing generated game page`);
  const image = path.join(root, game.thumbnail.replace(/^\//, ''));
  if (!fs.existsSync(image)) failures.push(`${game.slug}: missing thumbnail ${game.thumbnail}`);
}

if (popular.slugs.length === 0 || new Set(popular.slugs).size !== popular.slugs.length) failures.push('Popular collection must contain distinct game entries');
for (const slug of popular.slugs) {
  if (!games.some(game => game.slug === slug && game.status === 'published')) failures.push(`Popular collection references missing or unpublished game: ${slug}`);
}
if (!/^https:\/\//.test(popular.sourceUrl) || !/^\d{4}-\d{2}-\d{2}$/.test(popular.checkedOn)) failures.push('Popular collection needs an HTTPS source and date checked');

const newPicks = JSON.parse(fs.readFileSync(path.join(root, 'data', 'collections.json'), 'utf8')).newPicks;
if (newPicks) {
  if (!newPicks.title || !newPicks.slugs.length || new Set(newPicks.slugs).size !== newPicks.slugs.length) failures.push('New picks must have a title and distinct games');
  for (const slug of newPicks.slugs) {
    if (!games.some(game => game.slug === slug && game.status === 'published')) failures.push(`New picks references missing or unpublished game: ${slug}`);
  }
}

const fable = JSON.parse(fs.readFileSync(path.join(root, 'data', 'collections.json'), 'utf8')).fable;
const fablePages = fable ? Array.from({ length: Math.ceil(fable.slugs.length / fable.pageSize) }, (_, index) => index === 0 ? 'collections/fable-games/index.html' : `collections/fable-games/page/${index + 1}/index.html`) : [];
if (fable && (new Set(fable.slugs).size !== fable.slugs.length || !Number.isInteger(fable.pageSize) || fable.pageSize < 1)) failures.push('Fable collection has invalid pagination or duplicate entries');
for (const slug of fable?.slugs || []) if (!games.some(game => game.slug === slug && game.status === 'published')) failures.push(`Fable collection references missing game ${slug}`);
if (fable) {
  const shown = [];
  for (const page of fablePages) {
    const file = path.join(root, page);
    if (!fs.existsSync(file)) { failures.push(`Missing community collection page ${page}`); continue; }
    const html = fs.readFileSync(file, 'utf8');
    shown.push(...[...html.matchAll(/<a class="game-card" href="([^"]+)"/g)].map(match => match[1]));
  }
  const expected = fable.slugs.map(slug => games.find(game => game.slug === slug)?.gameUrl);
  if (JSON.stringify(shown) !== JSON.stringify(expected)) failures.push('Community collection pagination does not cover its entries exactly once in order');
}
const noindexFiles = new Set(['404.html', ...games.filter(game => game.indexable === false).map(game => `games/${game.slug}/index.html`)]);
const publicFiles = ['index.html','games.html','about-us.html','contact.html','privacy-policy.html','terms-of-use.html','404.html','categories/popular-games/index.html', ...categories.map(category => `categories/${category.slug}/index.html`), ...fablePages, ...games.filter(game => game.status === 'published').map(game => `games/${game.slug}/index.html`)];
const titles = new Map();
const descriptions = new Map();
const pageLinks = new Map();
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
for (const relative of publicFiles) {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) { failures.push(`Missing public page: ${relative}`); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  if (!title) failures.push(`${relative}: missing title`);
  else if (titles.has(title) && relative !== '404.html') failures.push(`${relative}: duplicate title also used by ${titles.get(title)}`);
  else titles.set(title, relative);
  if ((html.match(/<h1[ >]/g) || []).length !== 1) failures.push(`${relative}: expected exactly one H1`);
  if ((html.match(/rel="canonical"/g) || []).length !== 1) failures.push(`${relative}: expected exactly one canonical`);
  const canonicalPath = relative === 'index.html' ? '/' : `/${relative.replace(/index\.html$/, '')}`;
  if (!html.includes(`rel="canonical" href="https://gameul.com${canonicalPath}"`)) failures.push(`${relative}: canonical does not match the public URL`);
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!description || (html.match(/<meta name="description"/g) || []).length !== 1) failures.push(`${relative}: expected one nonempty meta description`);
  else if (descriptions.has(description)) failures.push(`${relative}: duplicate meta description also used by ${descriptions.get(description)}`);
  else descriptions.set(description, relative);
  const robots = html.match(/<meta name="robots" content="([^"]*)"/)?.[1] || '';
  if (noindexFiles.has(relative) ? !robots.includes('noindex') : !robots.startsWith('index, follow')) failures.push(`${relative}: unexpected indexing directive`);
  if (!html.includes(`property="og:url" content="https://gameul.com${canonicalPath}"`)) failures.push(`${relative}: social URL differs from canonical`);
  pageLinks.set(relative, [...html.matchAll(/href="(\/[^"?#]*)(?:[?#][^"]*)?"/g)].map(match => match[1] === '/' ? 'index.html' : match[1].slice(1) + (match[1].endsWith('/') ? 'index.html' : '')));
  if (/youxistudio\.online|GAME STUDIO|game studio/i.test(html)) failures.push(`${relative}: contains retired brand or domain`);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  if (new Set(ids).size !== ids.length) failures.push(`${relative}: duplicate HTML id`);
  for (const match of html.matchAll(/href="#([^"]+)"/g)) {
    if (!ids.includes(match[1])) failures.push(`${relative}: broken section link #${match[1]}`);
  }
  for (const match of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const resource = match[1].split(/[?#]/)[0];
    if (!resource || resource === '/') continue;
    const localPath = resource.endsWith('/') ? `${resource}index.html` : resource;
    if (!fs.existsSync(path.join(root, localPath.replace(/^\//, '')))) failures.push(`${relative}: broken local reference ${resource}`);
  }
  const schemas = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    try { schemas.push(JSON.parse(match[1])); } catch { failures.push(`${relative}: invalid JSON-LD`); }
  }
  const page = schemas.find(schema => schema['@id'] === `https://gameul.com${canonicalPath}#webpage`);
  if (!page || escapeHtml(page.name) !== title || escapeHtml(page.description) !== description) failures.push(`${relative}: WebPage metadata does not match visible document metadata`);
  if (page?.isPartOf?.['@id'] !== 'https://gameul.com/#website' || page?.publisher?.['@id'] !== 'https://gameul.com/#organization') failures.push(`${relative}: missing site/publisher identity`);
  for (const schema of schemas.filter(schema => schema['@type'] === 'ItemList')) {
    const items = schema.itemListElement || [];
    const cardUrls = new Set([...html.matchAll(/<a class="(?:game-card|portal-game-card[^\"]*)" href="([^\"]+)"/g)].map(match => `https://gameul.com${match[1]}`));
    const itemUrls = new Set(items.map(item => item.url));
    if (items.length !== schema.numberOfItems || itemUrls.size !== items.length || cardUrls.size !== itemUrls.size) failures.push(`${relative}: ItemList count differs from displayed game cards`);
    items.forEach((item, index) => {
      if (item.position !== index + 1 || !cardUrls.has(item.url)) failures.push(`${relative}: ItemList contains an undisplayed game or invalid position: ${item.url}`);
    });
  }
  for (const schema of schemas.filter(schema => ['VideoGame', 'CreativeWork'].includes(schema['@type']))) {
    if (page?.mainEntity?.['@id'] !== schema['@id'] || schema.mainEntityOfPage?.['@id'] !== page['@id']) failures.push(`${relative}: game entity is not linked to its guide page`);
  }
  for (const schema of schemas.filter(schema => schema['@type'] === 'FAQPage')) {
    for (const question of schema.mainEntity || []) {
      if (!html.includes(`<h3>${escapeHtml(question.name)}</h3>`) || !html.includes(`<p>${escapeHtml(question.acceptedAnswer?.text)}</p>`)) failures.push(`${relative}: FAQ markup differs from visible answer`);
    }
  }
}

const reached = new Set();
const pending = ['index.html'];
while (pending.length) {
  const page = pending.pop();
  if (reached.has(page)) continue;
  reached.add(page);
  for (const linked of pageLinks.get(page) || []) if (pageLinks.has(linked) && !reached.has(linked)) pending.push(linked);
}
for (const file of publicFiles.filter(file => file !== '404.html')) {
  if (!reached.has(file)) failures.push(`${file}: orphan page has no crawlable path from homepage`);
}

const ads = fs.readFileSync(path.join(root, 'ads.txt'), 'utf8').trim();
if (ads !== 'google.com, pub-8794607118520437, DIRECT, f08c47fec0942fa0') failures.push('ads.txt does not match the AdSense publisher record');

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
if (/youxistudio\.online/.test(sitemap)) failures.push('sitemap.xml contains retired domain');
for (const game of games.filter(game => game.status === 'published' && game.indexable !== false)) if (!sitemap.includes(`https://gameul.com${game.gameUrl}`)) failures.push(`${game.slug}: not listed in sitemap`);
const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
if (new Set(sitemapUrls).size !== sitemapUrls.length) failures.push('Sitemap contains duplicate URLs');
for (const relative of publicFiles.filter(file => !noindexFiles.has(file))) {
  const canonicalPath = relative === 'index.html' ? '/' : `/${relative.replace(/index\.html$/, '')}`;
  if (!sitemapUrls.includes(`https://gameul.com${canonicalPath}`)) failures.push(`${relative}: public page absent from sitemap`);
}
for (const url of sitemapUrls) {
  const relative = url.replace('https://gameul.com/', '') || 'index.html';
  const file = relative.endsWith('/') ? `${relative}index.html` : relative;
  if (!url.startsWith('https://gameul.com/') || !publicFiles.includes(file) || noindexFiles.has(file)) failures.push(`Sitemap contains non-canonical, noindex or non-public URL: ${url}`);
}
for (const category of categories) {
  const categoryFile = `categories/${category.slug}/index.html`;
  if (!pageLinks.get('index.html')?.includes(categoryFile)) failures.push(`${category.slug}: missing homepage category link`);
  const html = fs.readFileSync(path.join(root, categoryFile), 'utf8');
  if (category.seoTitle && !html.includes(`<title>${escapeHtml(category.seoTitle)}</title>`)) failures.push(`${category.slug}: wrong category title`);
  for (const [, slug] of category.guide.matchAll(/\[([a-z0-9-]+)\]/g)) {
    const linked = games.find(game => game.slug === slug && game.category === category.name && game.status === 'published');
    if (!linked || !html.includes(`<a href="${linked.gameUrl}">${escapeHtml(linked.title)}</a>`)) failures.push(`${category.slug}: missing guide link for ${slug}`);
  }
  for (const game of games.filter(game => game.status === 'published' && game.category === category.name)) {
    if (!html.includes(`href="${game.gameUrl}"`)) failures.push(`${category.slug}: missing member ${game.slug}`);
  }
}
for (const game of games.filter(game => game.status === 'published' && !game.mobileSupported)) {
  const html = fs.readFileSync(path.join(root, `games/${game.slug}/index.html`), 'utf8');
  if (/Mobile friendly|Desktop &amp; mobile|Desktop, tablet and mobile/.test(html)) failures.push(`${game.slug}: unsupported mobile claim`);
}

for (const script of ['scripts/build.mjs','scripts/check-site.mjs','scripts/import-fable.mjs','assets/js/site.js','assets/js/provider-game.js','assets/js/local-game.js','assets/js/game-runtime.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, script)], { encoding: 'utf8' });
  if (result.status !== 0) failures.push(`${script}: JavaScript syntax error\n${result.stderr}`);
}

const mazeGames = games.filter(game => game.category === 'Maze');
const mazeScenes = mazeGames.filter(game => game.gameType === 'local-iframe' && !game.mazeExtra).map(game => new URL(game.embedUrl, 'https://gameul.com').hash.slice(1));
if (mazeScenes.join(',') !== mazeJourney.join(',')) failures.push('Maze collection must list each supplied scene in journey order');
const mazeMenu = fs.readFileSync(path.join(root, 'categories/maze-games/index.html'), 'utf8');
if (!mazeMenu.includes('开始游戏 / Start journey') || !mazeMenu.includes('href="/games/dad-maze/#play-game"')) failures.push('Maze menu must preserve the supplied start-journey entry');
for (const relative of publicFiles) {
  if (!fs.readFileSync(path.join(root, relative), 'utf8').includes('href="/categories/maze-games/"')) failures.push(`${relative}: missing Maze Game navigation`);
}
const mazeAsset = fs.readFileSync(path.join(root, 'assets/games/xiaoman-maze/index.html'), 'utf8');
if (!mazeAsset.includes('content="noindex, follow"')) failures.push('Raw maze engine must not compete with its guide pages in search');
const mazeScript = [...mazeAsset.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).join('\n');
const mazeSyntax = spawnSync(process.execPath, ['--check', '--input-type=commonjs'], {input: mazeScript, encoding:'utf8'});
if (mazeSyntax.status !== 0) failures.push(`Local maze engine syntax error: ${mazeSyntax.stderr}`);

if (failures.length) {
  console.error(`Site check failed with ${failures.length} issue(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}

console.log(`Site check passed: ${publicFiles.length} public pages, ${games.length} games, valid ads.txt and sitemap.`);
