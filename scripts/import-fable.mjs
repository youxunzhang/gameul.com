import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const date = '2026-12-16';
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const save = (file, value) => fs.writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n');
const manifest = read('data/research/fable-5-2-links.json');
const auditFile = 'data/research/fable-source-audit.json';
const normalize = value => { const u = new URL(value); return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '') + u.search + u.hash; };
const decode = value => String(value || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&nbsp;/g, ' ');
const plain = value => decode(value.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const trim = (value, max = 280) => value.length <= max ? value : value.slice(0, max).replace(/\s+\S*$/, '') + '…';
const generic = value => !value || /^(Claude Artifact|Try out Artifacts|Create .* with|Make .* with|Vercel Security|Just a moment|Attention Required|404|Not Found|Application error)/i.test(value) || /security checkpoint|verify you are human|enable javascript and cookies/i.test(value);

async function fetchText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(14000) });
  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/') && !type.includes('json')) { await response.body?.cancel(); return { response, html: '' }; }
  const reader = response.body.getReader();
  const chunks = []; let bytes = 0;
  while (bytes < 1_200_000) { const part = await reader.read(); if (part.done) break; chunks.push(Buffer.from(part.value)); bytes += part.value.length; }
  await reader.cancel();
  return { response, html: Buffer.concat(chunks).toString('utf8') };
}

async function audit() {
  const directory = new Map();
  for (const name of ['games', '3d-worlds']) {
    const { html } = await fetchText(`https://raw.githubusercontent.com/fengyiqicoder/awesome-fable-5.2/main/all/${name}.zh-CN.md`);
    for (const card of html.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)) {
      const link = card[1].match(/<b><a href="([^"]+)">([\s\S]*?)<\/a><\/b>/);
      if (!link) continue;
      const creator = card[1].match(/<sub><a href="([^"]+)">(@[^<]+)<\/a>/);
      directory.set(normalize(decode(link[1])), { creator: creator ? decode(creator[2]) : null, creatorUrl: creator ? decode(creator[1]) : null });
    }
  }
  const candidates = manifest.entries.filter(item => !item.existingSlug);
  const previous = fs.existsSync(path.join(root, auditFile)) ? read(auditFile).entries : [];
  const cache = new Map(previous.map(item => [item.url, item]));
  const entries = new Array(candidates.length); let cursor = 0, done = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const index = cursor++, item = candidates[index];
      if (cache.has(item.url) && !process.argv.includes('--refresh')) { entries[index] = cache.get(item.url); done++; continue; }
      const result = { ...item, ...directory.get(normalize(item.url)), checkedOn: date, projectTitle: null, sourceDescription: null, controls: [], imageUrl: null, mobileSupported: null };
      try {
        const { response, html } = await fetchText(item.url.replace(/^http:/, 'https:'));
        result.statusCode = response.status; result.finalUrl = response.url;
        result.linkStatus = response.ok ? 'http_ok' : 'http_error';
        const metadata = new Map();
        for (const tag of html.matchAll(/<meta\b[^>]+>/gi)) {
          const attrs = new Map([...tag[0].matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)].map(m => [m[1].toLowerCase(), decode(m[3])]));
          metadata.set(attrs.get('property') || attrs.get('name'), attrs.get('content'));
        }
        result.projectTitle = trim(metadata.get('og:title') || plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || ''), 160);
        const description = metadata.get('description') || metadata.get('og:description');
        result.sourceDescription = !generic(description) ? trim(plain(description), 340) : null;
        const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] || '';
        const blocks = [...body.matchAll(/<(?:p|li|div|section)[^>]*>([^<]{8,500})<\/(?:p|li|div|section)>/gi)].map(m => plain(m[1]));
        result.controls = [...new Set(blocks.filter(text => /WASD|arrow keys|Space(?:bar)?\s+(?:to|[-–:]|jump)|click.{0,18}(?:move|shoot|drag)|controls:|drag.{0,20}(?:move|camera)/i.test(text)))].slice(0, 4).map(text => trim(text, 220));
        const image = metadata.get('og:image') || metadata.get('twitter:image');
        if (image && !/artifact-icons|favicon|\/logo[.\/-]/i.test(image)) {
          const url = new URL(image, response.url); if (url.protocol === 'https:') result.imageUrl = url.href;
        }
        if (/available.{0,30}(?:mobile|phone)|works on.{0,50}(?:iphone|android)|mobile[- ]friendly/i.test(result.sourceDescription || '')) result.mobileSupported = true;
        if (generic(result.projectTitle) || /checkpoint|captcha/i.test(result.projectTitle)) result.linkStatus = response.ok ? 'unverified_page' : 'http_error';
        if (new URL(response.url).hostname === 'github.com' || /higgsfield\.ai/.test(response.url)) result.resourceKind = 'project_page';
      } catch (error) { result.linkStatus = error.name === 'TimeoutError' ? 'timeout' : 'network_error'; result.statusCode = null; result.errorCode = error.cause?.code || error.name; }
      entries[index] = result; done++;
      if (done % 20 === 0) console.log(`Audited ${done}/${candidates.length}`);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  save(auditFile, { source: manifest.source, checkedOn: date, entries });
  console.log(JSON.stringify(entries.reduce((counts, item) => { counts[item.linkStatus] = (counts[item.linkStatus] || 0) + 1; return counts; }, {})));
}

const classify = row => {
  if (row.category === '3D 世界与场景') return '3D Experiences';
  const text = row.title.toLowerCase();
  if (/tennis|pong|匹克球|球场|足球|篮球|kickoff|冲浪|滑翔/.test(text)) return 'Sports';
  if (/赛车|卡丁车|漂移|驾驶|越野|追车|drift|racing|kart|grand prix|速降|飙车/.test(text)) return 'Racing';
  if (/塔防|策略|tower defense|cinderwatch/.test(text)) return 'Strategy';
  if (/数学|解谜|迷宫|卡牌|math|puzzle/.test(text)) return 'Puzzle';
  if (/电子宠物|宠物机|经营|教学|建造|飞行模拟|flight simulator|bakery|bistro|酿酒/.test(text)) return 'Simulation';
  if (/跑酷|平台|横版|企鹅|maple run/.test(text)) return 'Parkour';
  if (/射击|格斗|魂系|弹幕|fps|战斗|动作|武士|战纪|cod|追逐|幸存者|毁灭/.test(text)) return 'Action';
  if (/打砖块|果冻|恐龙|dodge|弹跳|滚球/.test(text)) return 'Arcade';
  return 'Adventure';
};
const xml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

async function apply() {
  const audit = read(auditFile), previousGames = read('data/games.json');
  const importUrls = new Set(audit.entries.map(row => normalize(row.url)));
  const games = previousGames.filter(game => game.listingType !== 'catalogue' || !importUrls.has(normalize(game.sourcePage)));
  const existingUrls = new Map(games.filter(game => game.externalUrl).map(game => [normalize(game.externalUrl), game]));
  const slugs = new Set(games.map(game => game.slug)); const added = [], artworkJobs = [];
  const descriptionCounts = new Map();
  for (const row of audit.entries) if (row.sourceDescription) descriptionCounts.set(row.sourceDescription, (descriptionCounts.get(row.sourceDescription) || 0) + 1);
  for (const row of audit.entries) {
    if (existingUrls.has(normalize(row.url))) continue;
    const name = row.title.trim();
    const latin = name.match(/^[^\u3400-\u9fff]+/)?.[0].trim();
    const urlPath = new URL(row.url).pathname.split('/').filter(Boolean).at(-1);
    let base = (latin || urlPath || 'fable-experience').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'fable-experience';
    let slug = base, count = 2; while (slugs.has(slug)) slug = `${base}-${count++}`; slugs.add(slug);
    const titlePrefix = /\d+年代/.test(name) ? latin?.replace(/\s+\d+$/, '') : latin;
    const title = titlePrefix && titlePrefix.length > 2 ? titlePrefix.replace(/[\s（(：:×–—-]+$/, '').trim() : name;
    const category = classify(row);
    const boilerplate = /^(?:Play|Discover|Create) .{0,100}(?:on Spawn|on patch|right in your browser|no downloads, no login)[.!]?$/i.test(row.sourceDescription || '');
    const indexable = row.linkStatus === 'http_ok' && !row.resourceKind && !!row.sourceDescription && row.sourceDescription.length >= 70 && !boilerplate && descriptionCounts.get(row.sourceDescription) === 1;
    const description = row.sourceDescription || `${title} is a ${row.category === '游戏' ? 'game' : '3D experience'} listed in the Fable community directory. Visit its original project page for the current release and controls.`;
    const game = {
      id: `external-fable-${slug}`, slug, title, originalTitle: row.title, category, tags: ['fable', 'community', row.title, category.toLowerCase()],
      description, thumbnail: `/assets/images/games/${slug}.svg`, gameType: 'external-link', gameUrl: `/games/${slug}/`,
      externalUrl: row.finalUrl?.startsWith('https:') && row.linkStatus === 'http_ok' ? row.finalUrl : row.url,
      sourceProvider: new URL(row.url).hostname.replace(/^www\./, ''), sourcePage: row.url, sourceCheckedOn: date,
      developer: null, listedCreator: row.creator, listedCreatorUrl: row.creatorUrl, licenseStatus: 'external-link',
      mobileSupported: row.mobileSupported, deviceSupportText: row.mobileSupported === true ? 'Mobile support is listed by the source website' : 'Check the current device requirements on the source website',
      featured: false, status: 'published', listingType: 'catalogue', contentKind: row.category === '游戏' ? 'game' : 'experience',
      indexable, indexingReason: indexable ? 'Project summary and source page verified' : row.resourceKind ? 'Source is a project/article page; playable release needs review' : row.linkStatus !== 'http_ok' ? 'Source availability or page identity needs review' : 'Detailed project information needs review',
      sourceStatus: row.linkStatus, sourceHttpStatus: row.statusCode, directoryUrl: manifest.source,
      seoTitle: `${title} – ${row.category === '游戏' ? 'Browser Game' : '3D Experience'} | Gameul`, seoDescription: trim(`${title}: ${description}`, 180),
      controls: row.controls, sourceSummary: row.sourceDescription,
      outboundCta: row.resourceKind ? 'Open project page' : 'Open original experience', signUp: 'Check the source website', freeToPlay: null,
      about: description, howToPlay: [], tips: [], faqs: []
    };
    artworkJobs.push(async () => {
    const prior = previousGames.find(item => item.sourcePage === row.url && item.listingType === 'catalogue');
    if (prior?.thumbnailSource === row.imageUrl && fs.existsSync(path.join(root, prior.thumbnail))) { game.thumbnail = prior.thumbnail; game.thumbnailSource = prior.thumbnailSource; }
    else if (row.imageUrl) {
      try {
        const response = await fetch(row.imageUrl, { signal: AbortSignal.timeout(7000) });
        const type = response.headers.get('content-type') || '';
        const ext = type.includes('jpeg') ? 'jpg' : type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : null;
        if (response.ok && ext && Number(response.headers.get('content-length') || 0) < 600000) {
          const reader = response.body.getReader(); const chunks = []; let size = 0;
          while (size < 600000) { const chunk = await reader.read(); if (chunk.done) break; chunks.push(Buffer.from(chunk.value)); size += chunk.value.length; }
          await reader.cancel();
          if (size > 100 && size < 600000) { game.thumbnail = `/assets/images/games/${slug}.${ext}`; fs.writeFileSync(path.join(root, game.thumbnail), Buffer.concat(chunks)); game.thumbnailSource = row.imageUrl; }
        } else await response.body?.cancel();
      } catch { /* A labelled local cover is used when the source artwork is unavailable. */ }
    }
    if (game.thumbnail.endsWith('.svg')) {
      const hue = [...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % 360;
      const words = title.split(/\s+/); const lines = []; let line = '';
      for (const word of words) { if ((line + ' ' + word).length > 27 && line) { lines.push(line); line = word; } else line += (line ? ' ' : '') + word; } if (line) lines.push(line);
      const text = lines.slice(0, 3).map((line, i) => `<text x="38" y="${170 + i * 48}" fill="white" font-size="34" font-family="Arial,sans-serif" font-weight="700">${xml(line)}</text>`).join('');
      fs.writeFileSync(path.join(root, game.thumbnail), `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="hsl(${hue} 42% 21%)"/><circle cx="540" cy="80" r="155" fill="hsl(${hue} 50% 35%)" opacity=".7"/><path d="M400 330l100-140 120 170" fill="none" stroke="white" stroke-width="2" opacity=".15"/><text x="38" y="64" fill="white" opacity=".7" font-family="Arial,sans-serif" font-size="18">${xml(category.toUpperCase())}</text>${text}<text x="38" y="360" fill="white" opacity=".6" font-family="Arial,sans-serif" font-size="16">GAMEUL · COMMUNITY PICK</text></svg>`);
    }
    });
    games.push(game); added.push(game); existingUrls.set(normalize(row.url), game);
    if (added.length % 20 === 0) console.log(`Imported ${added.length}/${audit.entries.length}`);
  }
  let artworkCursor = 0, artworkDone = 0;
  async function artworkWorker() { while (artworkCursor < artworkJobs.length) { await artworkJobs[artworkCursor++](); artworkDone++; if (artworkDone % 40 === 0) console.log(`Covers ${artworkDone}/${artworkJobs.length}`); } }
  await Promise.all([artworkWorker(), artworkWorker(), artworkWorker(), artworkWorker(), artworkWorker()]);
  save('data/games.json', games);
  const collections = read('data/collections.json');
  collections.fable = { title: 'Fable Community Games & 3D Worlds', pageSize: 24, sourceUrl: manifest.source, checkedOn: date, slugs: manifest.entries.map(row => existingUrls.get(normalize(row.url))?.slug).filter(Boolean) };
  save('data/collections.json', collections);
  save('data/research/fable-import-report.json', { importedOn: date, added: added.length, totalGames: games.length, indexableAdded: added.filter(game => game.indexable).length, reviewNeeded: added.filter(game => !game.indexable).map(game => ({ slug: game.slug, reason: game.indexingReason, url: game.sourcePage })) });
  console.log(`Added ${added.length}; total ${games.length}; ${added.filter(game => game.indexable).length} new pages ready for indexing.`);
}

if (process.argv.includes('--audit')) await audit();
else if (process.argv.includes('--apply')) await apply();
else console.log('Usage: node scripts/import-fable.mjs --audit | --apply');
