import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const games = JSON.parse(fs.readFileSync(path.join(root, 'data', 'games.json'), 'utf8'))
  .filter(game => game.status === 'published');
const collections = JSON.parse(fs.readFileSync(path.join(root, 'data', 'collections.json'), 'utf8'));
const popularCollection = collections.popular;
const newGames = (collections.newPicks?.slugs || []).map(slug => games.find(game => game.slug === slug)).filter(Boolean);
const fableGames = (collections.fable?.slugs || []).map(slug => games.find(game => game.slug === slug)).filter(Boolean);
const fablePageSize = collections.fable?.pageSize || 24;
const fablePageCount = Math.ceil(fableGames.length / fablePageSize);
const fableUrl = page => page === 1 ? '/collections/fable-games/' : `/collections/fable-games/page/${page}/`;
const popularGames = popularCollection.slugs.map(slug => games.find(game => game.slug === slug)).filter(Boolean);
const popularSlugs = new Set(popularGames.map(game => game.slug));
const categories = [...new Set(games.map(game => game.category))];
const categoryDefinitions = JSON.parse(fs.readFileSync(path.join(root, 'data', 'categories.json'), 'utf8'));
const activeCategories = categoryDefinitions.filter(category => categories.includes(category.name));
for (const category of categories) {
  if (!activeCategories.some(item => item.name === category)) throw new Error(`Missing category definition: ${category}`);
}
const today = new Date().toISOString().slice(0, 10);
const siteUrl = 'https://gameul.com';
const previousSitemap = fs.existsSync(path.join(root, 'sitemap.xml')) ? fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8') : '';
const previousDates = new Map([...previousSitemap.matchAll(/<url><loc>(.*?)<\/loc><lastmod>(.*?)<\/lastmod>/g)].map(match => [match[1], match[2]]));
const changedPages = new Set();

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const jsonLd = value => JSON.stringify(value).replace(/</g, '\\u003c');
const write = (relativePath, content) => {
  const target = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const output = content.trimStart();
  const previous = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (previous !== output) {
    changedPages.add(relativePath);
    fs.writeFileSync(target, output, 'utf8');
  }
};

const categoryUrl = category => `/categories/${activeCategories.find(item => item.name === category).slug}/`;
const categoryTitle = name => activeCategories.find(item => item.name === name).title || `${name} Games`;
const categoryLinks = (names = activeCategories.map(category => category.name)) =>
  `<nav class="category-links" aria-label="Browse game categories">${names.map(name => `<a class="chip" href="${categoryUrl(name)}">${escapeHtml(categoryTitle(name))}</a>`).join('')}</nav>`;
const breadcrumb = entries => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: entries.map(([name, url], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${siteUrl}${url}` }))
});

function head({ title, description, canonical, image = '/assets/images/games/minesweeper.svg', robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1', schemas = [], extraStyles = [] }) {
  const canonicalUrl = `${siteUrl}${canonical}`;
  const imageUrl = image.startsWith('http') ? image : `${siteUrl}${image}`;
  const collection = schemas.find(schema => schema['@type'] === 'CollectionPage');
  const game = schemas.find(schema => ['VideoGame', 'CreativeWork'].includes(schema['@type']));
  const list = schemas.find(schema => schema['@type'] === 'ItemList');
  const crumbs = schemas.find(schema => schema['@type'] === 'BreadcrumbList');
  const pageSchema = {
    '@context': 'https://schema.org', '@type': collection ? 'CollectionPage' : 'WebPage',
    '@id': `${canonicalUrl}#webpage`, url: canonicalUrl, name: title, description, inLanguage: 'en',
    isPartOf: { '@id': `${siteUrl}/#website` }, publisher: { '@id': `${siteUrl}/#organization` },
    ...(game ? { mainEntity: { '@id': game['@id'] } } : list ? { mainEntity: { '@id': `${canonicalUrl}#games-list` } } : {}),
    ...(crumbs ? { breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` } } : {})
  };
  const linkedSchemas = schemas.filter(schema => schema !== collection && schema !== websiteSchema).map(schema => ({
    ...schema,
    ...(schema === list ? { '@id': `${canonicalUrl}#games-list` } : {}),
    ...(schema === crumbs ? { '@id': `${canonicalUrl}#breadcrumb` } : {})
  }));
  return `
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="author" content="Gameul">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/site.css">${extraStyles.length ? '\n  ' + extraStyles.map(file => `<link rel="stylesheet" href="${escapeHtml(file)}">`).join('\n  ') : ''}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Gameul">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:image:alt" content="${escapeHtml(title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${imageUrl}">
  <meta name="twitter:image:alt" content="${escapeHtml(title)}">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8794607118520437" crossorigin="anonymous"></script>
  <script async src="https://www.googletagmanager.com/gtm.js?id=G-FMXRXC30DC"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());</script>
  ${[organizationSchema, websiteSchema, pageSchema, ...linkedSchemas].map(schema => `<script type="application/ld+json">${jsonLd(schema)}</script>`).join('\n  ')}`;
}

function header(current = '') {
  const navItem = (key, href, label) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  const homeSearch = current === 'home' ? `    <form class="portal-search" action="/games.html" method="get" data-game-search-form role="search">
      <span aria-hidden="true">⌕</span>
      <input type="search" name="q" aria-label="Search games" placeholder="Search games and categories">
      <button type="submit">Search</button>
    </form>
` : '';
  return `
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header${current === 'home' ? ' portal-header' : ''}">
  <div class="nav-shell${current === 'home' ? ' portal-nav-shell' : ''}">
    <a class="brand" href="/" aria-label="gameul.com home"><span class="brand-mark" aria-hidden="true">G</span><span>gameul.com</span></a>
${homeSearch}    <nav class="primary-nav${current === 'home' ? ' portal-primary-nav' : ''}" data-primary-nav aria-label="Main navigation">
      ${navItem('home', '/', 'Home')}
      ${navItem('popular', '/categories/popular-games/', 'Popular')}
      ${navItem('puzzle', '/categories/puzzle-games/', 'Puzzle')}
      ${navItem('word', '/categories/word-games/', 'Word')}
      ${navItem('parkour', '/categories/parkour-games/', 'Parkour')}
      ${navItem('maze', '/categories/maze-games/', 'Maze Game')}
      ${navItem('games', '/games.html', 'All Games')}
      ${navItem('about', '/about-us.html', 'About')}
    </nav>
    <a class="nav-search-link" href="/games.html#game-search" aria-label="Search games">⌕</a>
    <button class="menu-button" type="button" data-menu-button aria-expanded="false" aria-label="Open menu">☰</button>
  </div>
</header>`;
}

function footer() {
  return `
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div><h2>Gameul</h2><p>Play a Little, Every Day. Free browser games with no downloads and no sign-up required.</p></div>
      <div><h3>Play</h3><ul class="footer-links"><li><a href="/games.html">All Games</a></li><li><a href="/categories/popular-games/">Popular Games</a></li><li><a href="/categories/puzzle-games/">Puzzle Games</a></li><li><a href="/categories/word-games/">Word Games</a></li><li><a href="/categories/parkour-games/">Parkour Games</a></li><li><a href="/categories/maze-games/">Maze Game</a></li></ul></div>
      <div><h3>Gameul</h3><ul class="footer-links"><li><a href="/about-us.html">About Us</a></li><li><a href="/contact.html">Contact</a></li></ul></div>
      <div><h3>Legal</h3><ul class="footer-links"><li><a href="/privacy-policy.html">Privacy Policy</a></li><li><a href="/terms-of-use.html">Terms of Use</a></li></ul></div>
    </div>
    <div class="footer-bottom"><span>© <span data-current-year>2026</span> Gameul. All rights reserved.</span><span>Games run directly in your browser.</span></div>
  </div>
</footer>
<script defer src="/assets/js/site.js?v=20261230-1"></script>`;
}

function shareControls(title) {
  return `<div class="game-share" data-share-box>
  <span class="game-share-label">Share this game</span>
  <div class="game-share-actions">
    <button class="button secondary" type="button" data-share-button data-share-title="${escapeHtml(title)}">Share</button>
    <button class="button secondary" type="button" data-copy-link>Copy link</button>
  </div>
  <span class="game-share-status" data-share-status role="status" aria-live="polite"></span>
</div>`;
}

function card(game) {
  return `<a class="game-card" href="${game.gameUrl}" data-game-card data-title="${escapeHtml(game.title)}" data-category="${escapeHtml(game.category)}" data-popular="${popularSlugs.has(game.slug)}" data-mobile="${game.mobileSupported}" data-tags="${escapeHtml(game.tags.join(' '))}">
    <div class="game-card-media"><img src="${game.thumbnail}" alt="${escapeHtml(game.title)} ${game.listingType === "catalogue" ? "project cover" : "game preview"}" width="640" height="400" loading="lazy"></div>
    <div class="game-card-body"><span class="game-card-category">${escapeHtml(game.category)}</span><h3>${escapeHtml(game.title)}</h3><p>${escapeHtml(game.description)}</p><span class="game-card-cta">${game.listingType === "catalogue" ? "View project →" : "Play now →"}</span></div>
  </a>`;
}

function portalCard(game, className = '') {
  return `<a class="portal-game-card${className ? ` ${className}` : ''}" href="${game.gameUrl}" data-title="${escapeHtml(game.title)}" data-category="${escapeHtml(game.category)}" data-tags="${escapeHtml(game.tags.join(' '))}" aria-label="Play ${escapeHtml(game.title)} now">
    <img src="${game.thumbnail}" alt="" width="640" height="400" loading="${className.includes('is-eager') ? 'eager' : 'lazy'}"${className.includes('is-eager') ? ' fetchpriority="high"' : ''}>
    <div class="portal-game-copy"><span>${escapeHtml(game.category)}</span><h3>${escapeHtml(game.title)}</h3><strong>Play now <span aria-hidden="true">›</span></strong></div>
  </a>`;
}

function documentPage({ title, description, canonical, current, body, schemas = [], image, bodyClass = '', robots }) {
  return `<!doctype html>
<html lang="en">
<head>${head({ title, description, canonical, schemas, image, robots })}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${header(current)}
<main id="main-content">${body}</main>
${footer()}
</body>
</html>`;
}

const organizationSchema = {
  '@context': 'https://schema.org', '@type': 'Organization', '@id': `${siteUrl}/#organization`,
  name: 'Gameul', url: `${siteUrl}/`
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${siteUrl}/#website`,
  name: 'Gameul',
  alternateName: 'Gameul Games',
  url: `${siteUrl}/`,
  description: 'Discover free online puzzle, word, parkour and arcade games for your web browser.',
  inLanguage: 'en',
  publisher: { '@id': `${siteUrl}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: `${siteUrl}/games.html?q={search_term_string}`,
    'query-input': 'required name=search_term_string'
  }
};

const itemListSchema = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Free online games at Gameul',
  numberOfItems: games.length,
  itemListElement: games.map((game, index) => ({
    '@type': 'ListItem', position: index + 1, name: game.title, url: `${siteUrl}${game.gameUrl}`
  }))
};

const featured = games.filter(game => game.featured);
const puzzleGames = games.filter(game => game.category === 'Puzzle');
const parkourGames = games.filter(game => game.category === 'Parkour');
const mazeGames = games.filter(game => game.category === 'Maze');
const mazeJourney = mazeGames.filter(game => !game.mazeExtra);
const gameBySlug = slug => games.find(game => game.slug === slug);
const puzzleShowcase = ['minesweeper', 'sudoku', 'sliding-puzzle', 'memory-match'].map(gameBySlug).filter(Boolean);
const bloxdShowcase = ['bloxd-survival', 'bloxd-one-block', 'bloxd-bedwars', 'bloxd-skyblock'].map(gameBySlug).filter(Boolean);
const quickShowcase = ['crazy-motorcycle', 'panda-bubble-shooter', 'onet-master', 'ellie-and-friends-pre-fall-outfit'].map(gameBySlug).filter(Boolean);
const homeGames = [...new Map([...newGames, ...mazeGames, ...popularGames.slice(0, 10), ...puzzleShowcase, ...parkourGames, ...bloxdShowcase, ...quickShowcase].map(game => [game.slug, game])).values()];
const homeListSchema = {
  ...itemListSchema, name: 'Games featured on the Gameul homepage', numberOfItems: homeGames.length,
  itemListElement: homeGames.map((game, index) => ({ '@type': 'ListItem', position: index + 1, name: game.title, url: `${siteUrl}${game.gameUrl}` }))
};
const popularSourceNote = `<p class="collection-source">Selected from <a href="${escapeHtml(popularCollection.sourceUrl)}" target="_blank" rel="noopener noreferrer external">${escapeHtml(popularCollection.sourceLabel)}</a> · Checked <time datetime="${popularCollection.checkedOn}">${popularCollection.checkedOn}</time>.</p>`;

write('index.html', documentPage({
  title: 'Free Online Games – Play Instantly | Gameul',
  description: 'Play free word games, puzzles and mazes on Gameul. Browse parkour, strategy and party games by device, see the controls and find where to play.',
  canonical: '/', current: 'home', schemas: [websiteSchema, homeListSchema], bodyClass: 'home-page',
  body: `
  <div class="home-layout">
    <div class="home-content">
      <header class="home-intro">
        <div><p>Play a little, every day</p><h1 id="home-title">Free online games, ready to play</h1></div>
        <a href="/games.html">View all ${games.length} games <span aria-hidden="true">→</span></a>
      </header>

      ${categoryLinks([...new Set([...newGames.map(game => game.category), ...activeCategories.map(category => category.name)])])}
      ${newGames.length ? `<section class="independent-section" aria-labelledby="independent-title"><header class="section-header"><div><h2 id="independent-title">${escapeHtml(collections.newPicks.title)}</h2><p>Solve a word puzzle here, share a keyboard with friends or design a runway look.</p></div><a class="button secondary" href="/games.html#categories">All ${activeCategories.length} categories →</a></header><div class="home-collection home-collection-independent">${newGames.map((game, index) => portalCard(game, index < 2 ? 'is-eager' : '')).join('')}</div></section>` : ''}
      <section class="independent-section" aria-labelledby="maze-collection-title"><header class="section-header"><div><h2 id="maze-collection-title">Maze Game · 小满的迷宫之旅</h2><p>${mazeJourney.length} connected stages, two math mazes and a room to decorate.</p></div><a class="button secondary" href="/categories/maze-games/">Explore all ${mazeGames.length} games →</a></header><div class="home-collection home-collection-independent">${mazeGames.map(game => portalCard(game)).join('')}</div></section>
      <section class="home-collection home-collection-popular" id="popular-online-games" aria-labelledby="popular-collection-title">
        <a class="collection-lead collection-popular" href="/categories/popular-games/">
          <div><span>${popularGames.length} picks · Ready for your next break</span><h2 id="popular-collection-title">Popular Online Games</h2><strong>Explore all ${popularGames.length} games</strong></div>
          <img src="/assets/images/games/subway-surfers.jpg" alt="" width="640" height="400">
        </a>
        ${popularGames.slice(0, 10).map((game, index) => portalCard(game, !newGames.length && index < 2 ? 'is-eager' : '')).join('')}
      </section>

      <section class="home-collection" aria-labelledby="puzzle-collection-title">
        <a class="collection-lead collection-puzzle" href="/categories/puzzle-games/">
          <div><span>${puzzleGames.length} games</span><h2 id="puzzle-collection-title">Puzzle &amp;<br>Brain Games</h2><strong>Explore category <span aria-hidden="true">→</span></strong></div>
          <img src="/assets/images/games/minesweeper.svg" alt="" width="640" height="400">
        </a>
        ${puzzleShowcase.map((game, index) => portalCard(game, index === 0 ? 'is-priority' : '')).join('')}
      </section>

      <section class="home-collection home-collection-parkour" id="parkour-games" aria-labelledby="parkour-collection-title">
        <a class="collection-lead collection-parkour" href="/categories/parkour-games/">
          <div><span>${parkourGames.length} games · Run, jump, repeat</span><h2 id="parkour-collection-title">Parkour &amp; Running Games</h2><strong>Explore category</strong></div>
          <img src="/assets/images/games/obby-parkour-race.svg" alt="" width="640" height="400" loading="lazy">
        </a>
        ${parkourGames.map(game => portalCard(game)).join('')}
      </section>

      <section class="home-collection" aria-labelledby="bloxd-collection-title">
        <a class="collection-lead collection-bloxd" href="/games/bloxd-survival/">
          <div><span>Official Bloxd.io modes</span><h2 id="bloxd-collection-title">Voxel Worlds &amp;<br>Team Battles</h2><strong>Play Survival <span aria-hidden="true">→</span></strong></div>
          <img src="/assets/images/games/bloxd-survival.svg" alt="" width="640" height="400" loading="lazy">
        </a>
        ${bloxdShowcase.map(game => portalCard(game)).join('')}
      </section>

      <section class="home-collection" id="popular-games" aria-labelledby="quick-collection-title">
        <a class="collection-lead collection-quick" href="/games.html">
          <div><span>Quick picks</span><h2 id="quick-collection-title">Popular &amp;<br>Creative Games</h2><strong>See all games <span aria-hidden="true">→</span></strong></div>
          <img src="/assets/images/games/ellie-and-friends-pre-fall-outfit.jpg" alt="" width="640" height="400" loading="lazy">
        </a>
        ${quickShowcase.map(game => portalCard(game)).join('')}
      </section>

      <section class="home-seo-panel" aria-labelledby="why-gameul-title">
        <div><p class="eyebrow">No install. No account.</p><h2 id="why-gameul-title">Click a game and start playing</h2></div>
        <p>Choose a cover to find controls and start playing. Gameul originals play here; third-party titles open on their named source websites.</p>
        <div><a class="button" href="/games.html">Browse the game library</a>
          ${fableGames.length ? `<a class="button secondary" href="${fableUrl(1)}">Explore all ${fableGames.length} community picks →</a>` : ''}
        </div>
      </section>
    </div>
  </div>`
}));

write('games.html', documentPage({
  title: 'Online Games & 3D Experiences – Browse | Gameul',
  description: `Browse ${games.length} free browser games by category, title or device. Find controls and tips for puzzle, parkour, racing, sports and creative games.`,
  canonical: '/games.html', current: 'games', schemas: [itemListSchema, breadcrumb([['Home', '/'], ['All Games', '/games.html']])],
  body: `
  <div class="container">
    <header class="page-hero"><p class="eyebrow">Game library</p><h1>Online Games &amp; 3D Experiences</h1><p>Browse ${games.length} browser games, including Gameul originals and games on creator and provider websites. Choose a game for controls and a play button.</p></header>
    <section class="section compact" aria-labelledby="library-title" data-game-library>
      <h2 id="library-title" class="visually-hidden">Search and filter the game library</h2>
      <form class="search-form" id="game-search" action="/games.html" method="get" data-game-search-form role="search"><input data-library-search type="search" name="q" aria-label="Search the game library" placeholder="Search by game, category or tag"><button type="submit">Search</button></form>
      <div class="library-options"><label for="device-filter">Device</label><select id="device-filter" data-device-filter><option value="all">Any device</option><option value="mobile">Mobile supported</option><option value="desktop">Desktop only</option></select><button class="filter-button" type="button" data-clear-filters>Clear filters</button></div>
      <div class="filter-bar" style="margin-top:1rem"><button class="filter-button" type="button" data-category-filter="all" aria-pressed="true">All</button><button class="filter-button" type="button" data-category-filter="popular" aria-pressed="false">Popular ${popularGames.length}</button>${categories.map(category => `<button class="filter-button" type="button" data-category-filter="${escapeHtml(category.toLowerCase())}" aria-pressed="false">${escapeHtml(category)}</button>`).join('')}<span class="chip" data-results-count role="status" aria-live="polite">${games.length} games</span></div>
      <div class="game-grid" style="margin-top:1.2rem">${games.map(card).join('')}</div>
      <div class="empty-state" data-empty-state hidden><strong>No games found.</strong><br>Try a shorter title or choose another category.</div>
    </section>
    <section class="section compact" id="categories" aria-label="Browse by category"><h2>Explore game categories</h2>${categoryLinks()}</section>
  </div>`
}));

function categoryPage(category) {
  const mazeStart = category.name === 'Maze' ? `<section class="content-card maze-journey-intro"><h2>开始游戏 · Start the complete journey</h2><p>Follow the ${mazeJourney.length} main stages in order, or choose a separate activity below.</p><a class="button" href="/games/dad-maze/#play-game">开始游戏 / Start journey →</a><p>${mazeJourney.map(game => escapeHtml(game.title)).join(' → ')}</p></section>` : '';
  const categoryGames = games.filter(game => game.category === category.name);
  const guide = escapeHtml(category.guide).replace(/\[([a-z0-9-]+)\]/g, (_, slug) => {
    const member = categoryGames.find(game => game.slug === slug);
    if (!member) throw new Error(`Unknown game in ${category.name} guide: ${slug}`);
    return `<a href="${member.gameUrl}">${escapeHtml(member.title)}</a>`;
  });
  const canonical = categoryUrl(category.name);
  const title = categoryTitle(category.name);
  const description = category.seoDescription || category.intro;
  const listSchema = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title, numberOfItems: categoryGames.length,
    itemListElement: categoryGames.map((game, index) => ({ '@type': 'ListItem', position: index + 1, name: game.title, url: siteUrl + game.gameUrl }))
  };
  return documentPage({
    title: category.seoTitle || title + ' – Free Online Browser Games | Gameul', description, canonical,
    current: category.name.toLowerCase(), image: (categoryGames.find(game => game.indexable !== false) || categoryGames[0]).thumbnail,
    schemas: [listSchema, breadcrumb([['Home', '/'], [title, canonical]]), {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description, url: siteUrl + canonical,
      isPartOf: { '@type': 'WebSite', name: 'Gameul', url: siteUrl + '/' }
    }],
    body: `<div class="container"><header class="page-hero"><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / ${escapeHtml(title)}</nav><p class="eyebrow">Game category</p><h1>${category.name === "3D Experiences" ? escapeHtml(title) : "Free Online " + escapeHtml(title)}</h1><p>${escapeHtml(category.intro)} ${category.name === 'Maze' ? 'Choose a scene below to play directly in your browser.' : 'Choose a game for its controls and play options. Gameul originals play here; provider links open on the named platform.'}</p></header>${mazeStart}<section class="section compact" aria-labelledby="category-games"><div class="section-header"><div><h2 id="category-games">Choose a game</h2><p>${categoryGames.length} ${category.name.toLowerCase()} ${categoryGames.length === 1 ? 'game' : 'games'} to explore.</p></div></div><div class="game-grid">${categoryGames.map(card).join('')}</div></section><section class="section compact"><div class="content-card"><h2>Choosing ${/^[aeiou]/i.test(category.name) ? "an" : "a"} ${category.name.toLowerCase()} game</h2><p>${guide}</p><h3>Where do these games run?</h3><p>${category.name === 'Maze' ? 'Play each scene here with the keyboard, mouse or on-screen controls shown in its guide.' : 'Each game page identifies its provider and device support. Some titles run on Gameul, while the named source play button opens its page in a new tab.'}</p></div></section><section class="section compact"><h2>Explore more game categories</h2>${categoryLinks()}</section></div>`
  });
}

for (const category of activeCategories) write('categories/' + category.slug + '/index.html', categoryPage(category));

for (let page = 1; page <= fablePageCount; page++) {
  const members = fableGames.slice((page - 1) * fablePageSize, page * fablePageSize);
  const canonical = fableUrl(page);
  const pagination = `<nav class="filter-bar collection-pagination" aria-label="Community collection pages">${Array.from({ length: fablePageCount }, (_, index) => `<a class="chip" href="${fableUrl(index + 1)}"${page === index + 1 ? ' aria-current="page"' : ''}>Page ${index + 1}</a>`).join('')}</nav>`;
  write(canonical.slice(1) + 'index.html', documentPage({
    title: `Fable Community Games & 3D Worlds – Page ${page} | Gameul`,
    description: `Explore page ${page} of the Fable community collection: ${members.slice(0, 3).map(game => game.title).join(', ')} and more. Find original project links and access notes.`,
    canonical, image: members[0].thumbnail,
    schemas: [breadcrumb([['Home', '/'], ['Fable Community', canonical]]), {
      '@context': 'https://schema.org', '@type': 'CollectionPage'
    }, { '@context': 'https://schema.org', '@type': 'ItemList', name: `Fable Community – Page ${page}`, numberOfItems: members.length,
      itemListElement: members.map((game, index) => ({ '@type': 'ListItem', position: index + 1, name: game.title, url: siteUrl + game.gameUrl })) }],
    body: `<div class="container"><header class="page-hero"><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / Fable Community / Page ${page}</nav><p class="eyebrow">Community collection · ${fableGames.length} projects</p><h1>Fable Games &amp; 3D Worlds</h1><p>Discover independent games, interactive scenes and experimental worlds. Each entry has its own guide with the original source, device guidance and access notes.</p><p>Selected from <a href="${escapeHtml(collections.fable.sourceUrl)}" target="_blank" rel="noopener noreferrer external">Awesome Fable 5.2</a>. Source pages checked ${collections.fable.checkedOn}.</p></header>${pagination}<section class="section compact" aria-label="Community picks on page ${page}"><p>Showing ${(page - 1) * fablePageSize + 1}–${(page - 1) * fablePageSize + members.length} of ${fableGames.length} projects.</p><div class="game-grid">${members.map(card).join('')}</div></section>${pagination}</div>`
  }));
}

write('categories/popular-games/index.html', documentPage({
  title: `${popularGames.length} Popular Online Games – Browser Game Picks | Gameul`,
  description: `Discover ${popularGames.length} popular online games including Level Devil, Drive Mad, Subway Surfers and Monkey Mart. Find guides and play links to Poki.`,
  canonical: '/categories/popular-games/', current: 'popular', image: '/assets/images/games/subway-surfers.jpg',
  schemas: [breadcrumb([['Home', '/'], ['Popular Games', '/categories/popular-games/']]), {
    '@context': 'https://schema.org', '@type': 'ItemList', name: popularCollection.title,
    numberOfItems: popularGames.length,
    itemListElement: popularGames.map((game, index) => ({
      '@type': 'ListItem', position: index + 1, name: game.title, url: `${siteUrl}${game.gameUrl}`
    }))
  }],
  body: `<div class="container"><header class="page-hero"><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / Popular Games</nav><p class="eyebrow">${popularGames.length} browser game picks</p><h1>Popular Online Games</h1><p>Find your next favorite, from running and racing to team adventures and a busy monkey supermarket. Choose a game for controls, tips and a play button that opens Poki.</p>${popularSourceNote}</header><section class="section compact" aria-labelledby="popular-games-title"><div class="section-header"><div><h2 id="popular-games-title">Choose your next game</h2><p>${popularGames.length} popular games, ready to explore.</p></div></div><div class="game-grid">${popularGames.map(card).join('')}</div></section></div>`
}));

function catalogueGamePage(game) {
  const canonical = game.gameUrl;
  const sourceOk = game.sourceStatus === 'http_ok';
  const access = sourceOk ? 'Source page responded when checked.' : game.sourceHttpStatus ? `The original source returned HTTP ${game.sourceHttpStatus} when checked. You can retry the original link.` : 'Source access could not be confirmed during the last check. You can retry the original link.';
  const kind = game.contentKind === 'experience' ? '3D experience' : 'game';
  const related = games.filter(candidate => candidate.slug !== game.slug).sort((a, b) => Number(b.category === game.category) - Number(a.category === game.category) || a.title.localeCompare(b.title, 'en')).slice(0, 4);
  const entity = game.indexable ? [{ '@context': 'https://schema.org', '@type': game.contentKind === 'experience' ? 'CreativeWork' : 'VideoGame', '@id': `${siteUrl}${canonical}#game`, name: game.title, description: game.description, url: siteUrl + canonical, image: siteUrl + game.thumbnail, genre: game.category, sameAs: game.sourcePage, mainEntityOfPage: { '@id': `${siteUrl}${canonical}#webpage` } }] : [];
  return documentPage({
    title: game.seoTitle, description: game.seoDescription, canonical, image: game.thumbnail,
    robots: game.indexable ? undefined : 'noindex, follow',
    schemas: [breadcrumb([['Home', '/'], [categoryTitle(game.category), categoryUrl(game.category)], [game.title, canonical]]), ...entity],
    body: `<div class="container game-page"><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${categoryUrl(game.category)}">${escapeHtml(categoryTitle(game.category))}</a> / ${escapeHtml(game.title)}</nav><header class="game-heading"><p class="eyebrow">Community ${kind}</p><h1>${escapeHtml(game.title)}</h1><p>${escapeHtml(game.description)}</p><div class="game-badges"><span class="game-badge">${escapeHtml(game.category)}</span><span class="game-badge">Opens on ${escapeHtml(game.sourceProvider)}</span></div></header>${shareControls(game.title)}<nav class="category-links" aria-label="Project guide sections"><a class="chip" href="#play-game">Open project</a><a class="chip" href="#project-details">Project details</a>${game.controls.length ? '<a class="chip" href="#game-controls">Controls</a>' : ''}</nav><section class="game-shell" id="play-game" aria-label="Open ${escapeHtml(game.title)}"><div class="game-stage outbound-game-stage"><img src="${game.thumbnail}" alt="${escapeHtml(game.title)} cover" width="1200" height="750"><div class="outbound-game-copy"><span>Original project website</span><h2>${escapeHtml(game.title)}</h2><p>${escapeHtml(game.outboundCta === 'Open project page' ? 'This entry links to a repository or project description. Check that page for its playable release.' : `Open ${game.sourceProvider} in a new tab to find the current release.`)}</p><a class="button outbound-play-button" href="${escapeHtml(game.externalUrl)}" target="_blank" rel="noopener noreferrer external">${escapeHtml(game.outboundCta)} ↗</a></div></div></section><p class="notice">${escapeHtml(access)} Checked <time datetime="${game.sourceCheckedOn}">${game.sourceCheckedOn}</time>.</p><section class="section" id="project-details"><div class="prose-layout"><article class="content-card"><h2>About ${escapeHtml(game.title)}</h2><p><strong>Directory listing:</strong> ${escapeHtml(game.originalTitle || game.title)}</p>${game.sourceSummary ? `<p>${escapeHtml(game.sourceSummary)}</p><p>Summary source: <a href="${escapeHtml(game.sourcePage)}" target="_blank" rel="noopener noreferrer external">${escapeHtml(game.sourceProvider)}</a>.</p>` : `<p>This ${kind} is listed as <strong>${escapeHtml(game.title)}</strong> in the community directory. Open its original page for release details.</p>`}<h3>Opening this project</h3><p>Follow the original project link above. Allow the source to finish loading, then use its start screen or project instructions. Availability, account requirements and supported devices are set by that website.</p>${game.controls.length ? `<section id="game-controls"><h2>Controls listed on the source page</h2><ul>${game.controls.map(control => `<li>${escapeHtml(control)}</li>`).join('')}</ul></section>` : '<h3>Controls</h3><p>Check the original project’s control panel before starting. Specific key bindings have not been verified for this entry.</p>'}</article><aside class="content-card"><h2>Source &amp; access</h2><p><strong>Type:</strong> ${kind}</p><p><strong>Device support:</strong> ${escapeHtml(game.deviceSupportText)}</p><p><strong>Account requirements:</strong> Check the original website.</p>${game.listedCreator ? `<p><strong>Creator listed in directory:</strong> <a href="${escapeHtml(game.listedCreatorUrl)}" target="_blank" rel="noopener noreferrer external">${escapeHtml(game.listedCreator)}</a></p>` : ''}<p><a href="${escapeHtml(game.directoryUrl)}" target="_blank" rel="noopener noreferrer external">Community directory reference</a></p><a class="button secondary" href="${categoryUrl(game.category)}">Browse ${escapeHtml(categoryTitle(game.category))}</a><p><a href="${fableUrl(1)}">Explore the Fable community collection →</a></p></aside></div></section><section class="section" aria-labelledby="related-title"><h2 id="related-title">Explore similar projects</h2><div class="game-grid">${related.map(card).join('')}</div></section></div>`
  });
}

function gamePage(game) {
  if (game.listingType === 'catalogue') return catalogueGamePage(game);
  const isExternal = game.gameType === 'external-iframe';
  const isOfficialSiteIframe = game.gameType === 'official-site-iframe';
  const isProviderIframe = game.gameType === 'provider-iframe';
  const isLocalIframe = game.gameType === 'local-iframe';
  const isExternalLink = game.gameType === 'external-link';
  const isThirdParty = isExternal || isOfficialSiteIframe || isProviderIframe || isExternalLink;
  const gameCategoryUrl = categoryUrl(game.category);
  const developerName = game.developer || (isThirdParty ? null : 'Gameul');
  const deviceBadge = game.mobileSupported === true ? 'Desktop &amp; mobile' : game.mobileSupported === false ? 'Desktop keyboard' : 'Check device support';
  const deviceDetails = game.deviceSupportText || (game.mobileSupported === true ? 'Desktop, tablet and mobile' : game.mobileSupported === false ? 'Desktop' : 'Check the source website');
  const gameSurface = isLocalIframe
    ? `<div class="game-stage local-game-stage" data-local-game><iframe src="${escapeHtml(game.embedUrl)}" data-local-player title="Play ${escapeHtml(game.title)}" width="1100" height="${game.embedHeight || 850}" loading="lazy" tabindex="0" allow="fullscreen" allowfullscreen></iframe></div>`
    : isProviderIframe
    ? `<div class="game-stage external-game-stage provider-game-stage" data-provider-game><div class="provider-game-launch" data-provider-launch><img src="${game.thumbnail}" alt="${escapeHtml(game.title)} preview" width="960" height="320"><button class="button" type="button" data-load-provider-game>Start game</button></div><iframe data-desktop-src="${escapeHtml(game.embedUrl)}"${game.mobileEmbedUrl ? ` data-mobile-src="${escapeHtml(game.mobileEmbedUrl)}"` : ''} title="Play ${escapeHtml(game.title)}" width="${game.embedWidth || 1056}" height="${game.embedHeight || 720}" allow="autoplay; fullscreen; gamepad" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" hidden></iframe></div>`
    : isExternal
    ? `<div class="game-stage external-game-stage" data-external-game="${escapeHtml(game.slug)}"><iframe src="${escapeHtml(game.embedUrl)}" data-gd-embed data-gd-game-id="${escapeHtml(game.embedId)}" title="Play ${escapeHtml(game.title)}" width="${game.embedWidth || 800}" height="${game.embedHeight || 600}" scrolling="no" frameborder="0" allow="autoplay; fullscreen; gamepad" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : isOfficialSiteIframe
      ? `<div class="game-stage external-game-stage bloxd-game-stage" data-external-game="${escapeHtml(game.slug)}"><iframe src="${escapeHtml(game.embedUrl)}" title="Play ${escapeHtml(game.title)} on the official Bloxd.io service" width="${game.embedWidth || 1440}" height="${game.embedHeight || 810}" scrolling="no" frameborder="0" allow="autoplay; fullscreen; gamepad" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : isExternalLink
      ? `<div class="game-stage outbound-game-stage"><img src="${game.thumbnail}" alt="${escapeHtml(game.title)} preview" width="1200" height="750"><div class="outbound-game-copy"><span>Official game website</span><h2>${escapeHtml(game.outboundHeading || `Play ${game.title}`)}</h2><p>${escapeHtml(game.outboundDescription || `This game runs on ${game.sourceProvider}. Open the official page to start playing.`)}</p><a class="button outbound-play-button" href="${escapeHtml(game.externalUrl)}" target="_blank" rel="noopener noreferrer external">${escapeHtml(game.outboundCta || `Play on ${game.sourceProvider}`)} <span aria-hidden="true">↗</span></a></div></div>`
    : `<div class="game-stage" data-game-runtime="${game.slug}"><p>Loading ${escapeHtml(game.title)}…</p></div>`;
  const providerDetails = isThirdParty
    ? `${developerName ? `<p><strong>Developer:</strong> ${escapeHtml(developerName)}</p>` : ''}<p><strong>Source:</strong> <a href="${escapeHtml(game.sourcePage)}" rel="noopener noreferrer">${escapeHtml(game.sourceProvider)}</a></p>${game.sourceCheckedOn ? `<p><strong>Provider listing checked:</strong> <time datetime="${game.sourceCheckedOn}">${game.sourceCheckedOn}</time></p>` : ''}`
    : `<p><strong>Developer:</strong> Gameul</p>`;
  const thirdPartyNotice = isLocalIframe
    ? `<p class="notice">This game plays here with its original Chinese interface. <a href="${escapeHtml(game.embedUrl)}" target="_blank" rel="noopener">Open the game in a full page ↗</a> · <a href="/categories/maze-games/">Choose another maze</a></p>`
    : isProviderIframe
    ? `<p class="third-party-game-note"><span data-provider-status role="status">Press Start game to load the player from ${escapeHtml(game.sourceProvider)}.</span> <a href="${escapeHtml(game.sourcePage)}" target="_blank" rel="noopener noreferrer external">Open the original site ↗</a></p>`
    : isOfficialSiteIframe
    ? `<p class="third-party-game-note">This multiplayer game is loaded from the official Bloxd.io website. Bloxd.io provides the game, accounts, privacy choices and online services. <a href="${escapeHtml(game.sourcePage)}" target="_blank" rel="noopener noreferrer external">Open the official mode page</a>.</p>`
    : '';
  const genericTags = new Set(['popular', 'online', '热门']);
  const tagSet = new Set(game.tags.map(tag => tag.toLowerCase()).filter(tag => !genericTags.has(tag)));
  const relatedScore = candidate => (candidate.category === game.category ? 20 : 0) +
    candidate.tags.filter(tag => tagSet.has(tag.toLowerCase())).length * 3;
  const related = games.filter(candidate => candidate.slug !== game.slug)
    .sort((a, b) => relatedScore(b) - relatedScore(a) || a.title.localeCompare(b.title, 'en'))
    .slice(0, 4);
  const canonical = `/games/${game.slug}/`;
  const videoGameSchema = {
    '@context': 'https://schema.org', '@type': 'VideoGame', name: game.title, description: game.description,
    '@id': `${siteUrl}${canonical}#game`, mainEntityOfPage: { '@id': `${siteUrl}${canonical}#webpage` },
    url: `${siteUrl}${canonical}`, image: `${siteUrl}${game.thumbnail}`, genre: [game.category],
    gamePlatform: 'Web Browser', playMode: game.playMode || (isExternalLink ? 'MultiPlayer' : 'SinglePlayer'), applicationCategory: 'Game', inLanguage: game.inLanguage || 'en',
    ...(developerName ? { author: { '@type': game.developerType || 'Organization', name: developerName, url: game.developerUrl || (isThirdParty ? game.sourcePage : `${siteUrl}/`) } } : {}),
    ...(isExternalLink || isProviderIframe ? { sameAs: game.externalUrl } : {}),
    ...(isOfficialSiteIframe ? { sameAs: game.sourcePage } : {})
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: `${game.category} Games`, item: `${siteUrl}${gameCategoryUrl}` },
      { '@type': 'ListItem', position: 3, name: game.title, item: `${siteUrl}${canonical}` }
    ]
  };
  const faqSchema = {
    '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${siteUrl}${canonical}#faq`,
    isPartOf: { '@id': `${siteUrl}${canonical}#webpage` }, mainEntity: game.faqs.map(faq => ({
      '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: faq.answer }
    }))
  };
  return `<!doctype html><html lang="en"><head>${head({ title: game.seoTitle, description: game.seoDescription, canonical, image: game.thumbnail, schemas: [videoGameSchema, breadcrumbSchema, faqSchema], extraStyles: isLocalIframe ? ['/assets/css/local-game.css'] : isProviderIframe ? ['/assets/css/provider-game.css'] : [] })}</head><body>
${header(game.category === 'Maze' ? 'maze' : '')}
<main id="main-content" class="game-page"><div class="container">
  <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${gameCategoryUrl}">${escapeHtml(game.category)} Games</a> / ${escapeHtml(game.title)}</nav>
  <header class="game-heading"><p class="eyebrow">${escapeHtml(game.category)} game</p><h1>${escapeHtml(game.title)}</h1><p>${escapeHtml(game.description)}</p><div class="game-badges"><span class="game-badge">Free to play</span><span class="game-badge">No download</span><span class="game-badge">${deviceBadge}</span></div></header>
  ${shareControls(game.title)}
  <nav class="category-links game-section-links" aria-label="Game guide sections"><a class="chip" href="#play-game">Play options</a><a class="chip" href="#how-to-play">How to play</a><a class="chip" href="#game-controls">Controls</a><a class="chip" href="#game-tips">Tips</a></nav>
  <section class="game-shell" id="play-game" data-game-shell aria-label="Play ${escapeHtml(game.title)}">
    <div class="game-toolbar"><span>${isLocalIframe ? 'Maze Game · plays directly on this page' : isExternalLink ? `${escapeHtml(game.sourceProvider)} game · opens on the official website` : `${isThirdParty ? `${escapeHtml(game.sourceProvider)} game` : 'Gameul original'} · runs in your browser`}</span>${isExternalLink ? '' : `<div class="game-toolbar-actions">${isLocalIframe ? '<button type="button" data-focus-local-game>Use keyboard</button>' : ''}<button type="button" data-fullscreen>Full screen</button></div>`}</div>
    ${gameSurface}
  </section>
${thirdPartyNotice}
  <section class="section"><div class="prose-layout"><article class="content-card"><section><h2>About This Game</h2><p>${escapeHtml(game.about)}</p></section><section id="how-to-play"><h2>How to Play</h2><ol>${game.howToPlay.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ol></section><section id="game-controls"><h2>Controls</h2><ul>${game.controls.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section><section id="game-tips"><h2>Tips and Strategies</h2><ul>${game.tips.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section><section><h2>Frequently Asked Questions</h2>${game.faqs.map(faq => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`).join('')}</section></article><aside class="content-card"><h2>Game details</h2><p><strong>Category:</strong> <a href="${gameCategoryUrl}">${escapeHtml(game.category)} Games</a></p><p><strong>Device support:</strong> ${escapeHtml(deviceDetails)}</p><p><strong>Sign-up:</strong> ${escapeHtml(game.signUp || "Not required")}</p>${providerDetails}<a class="button secondary" href="${gameCategoryUrl}">Browse ${escapeHtml(game.category)} games</a></aside></div></section>
  <section class="section" aria-labelledby="related-title"><div class="section-header"><div><p class="eyebrow">Keep playing</p><h2 id="related-title">More Games Like This</h2></div></div><div class="game-grid">${related.map(card).join('')}</div></section>
</div></main>${footer()}${isLocalIframe ? '<script defer src="/assets/js/local-game.js"></script>' : isProviderIframe ? '<script defer src="/assets/js/provider-game.js"></script>' : ''}${isThirdParty || isLocalIframe ? '' : '<script defer src="/assets/js/game-runtime.js"></script>'}</body></html>`;
}

games.forEach(game => write(`games/${game.slug}/index.html`, gamePage(game)));

function infoPage({ filename, title, description, heading, current = '', content }) {
  write(filename, documentPage({ title, description, canonical: `/${filename}`, current, body: `<div class="container"><header class="page-hero"><p class="eyebrow">Gameul</p><h1>${heading}</h1><p>${description}</p></header><section class="section compact"><div class="content-card">${content}</div></section></div>` }));
}

infoPage({
  filename: 'about-us.html', title: 'About Gameul – Free Browser Games', heading: 'About Gameul', current: 'about',
  description: 'Learn how Gameul builds a focused collection of free, original browser games for quick and accessible play.',
  content: `<h2>Play a Little, Every Day.</h2><p>Gameul is an independent HTML5 game site for people who want to play without an install, account or long setup. We build lightweight games that work directly in modern desktop and mobile browsers.</p><h2>How games are published</h2><p>Every public game must load correctly, match its title and artwork, include clear controls, and work on supported devices. Gameul original games are developed for this site. Third-party games are published only when their source and commercial usage rights are documented.</p><h2>Our approach</h2><ul><li>Useful gameplay comes before the size of the catalogue.</li><li>Game descriptions and instructions are written for the actual game.</li><li>We do not invent ratings, player counts or popularity claims.</li><li>Accessibility, responsive design and fast loading are part of every release.</li></ul>`
});

infoPage({
  filename: 'contact.html', title: 'Contact Gameul', heading: 'Contact Gameul',
  description: 'Contact Gameul about player support, accessibility, licensing, privacy or business enquiries.',
  content: `<h2>How can we help?</h2><p>For game support, accessibility feedback, licensing questions, privacy requests or business enquiries, email <a href="mailto:business@gameul.com">business@gameul.com</a>.</p><h2>What to include</h2><p>For a game issue, include the game title, device, browser and a short description of what happened. Please do not send passwords, payment details or other sensitive information.</p><p class="notice">Response times can vary. Gameul does not currently offer telephone support.</p>`
});

infoPage({
  filename: 'privacy-policy.html', title: 'Privacy Policy | Gameul', heading: 'Privacy Policy',
  description: 'Read how Gameul uses browser storage, analytics, advertising services and contact information.',
  content: `<p><strong>Last updated:</strong> November 15, 2026</p><h2>Overview</h2><p>Gameul provides browser-based games without requiring a Gameul account. This policy explains information that may be processed when you use the site.</p><h2>Browser storage</h2><p>Some games use local storage on your device to remember settings, progress or best scores. This information remains in your browser unless you clear it. Gameul does not use this game data to identify you.</p><h2>Embedded third-party games</h2><p>Some game pages embed an official third-party service, such as Bloxd.io or GameDistribution. The provider may process cookies, device information, account details or gameplay data inside its frame under its own privacy policy and consent controls. Gameul identifies the provider on each applicable game page.</p><h2>Analytics</h2><p>Gameul uses Google Analytics to understand general site usage, such as pages viewed, device type and approximate region. Google may process identifiers, IP address and browser information according to its own policies.</p><h2>Advertising</h2><p>Gameul uses Google AdSense. Google and its partners may use cookies, web beacons, IP addresses or similar technologies to deliver, measure and protect advertising. Depending on your location and choices, advertising may be personalized or non-personalized. Learn more about <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses information from partner sites</a>.</p><h2>Consent choices</h2><p>Where required, Gameul uses consent controls made available for Google advertising and analytics services. Embedded providers may show their own consent prompts. You may also manage or clear cookies and local storage in your browser settings.</p><h2>Contact</h2><p>If you have a privacy request, email <a href="mailto:business@gameul.com">business@gameul.com</a>. Please do not include unnecessary sensitive information.</p><h2>Changes</h2><p>We may update this policy when our services or legal obligations change. The date above shows the latest revision.</p>`
});

infoPage({
  filename: 'terms-of-use.html', title: 'Terms of Use | Gameul', heading: 'Terms of Use',
  description: 'Read the rules that apply when accessing and playing games on Gameul.',
  content: `<p><strong>Last updated:</strong> October 18, 2026</p><h2>Using Gameul</h2><p>You may use Gameul for personal, non-commercial entertainment. You must not interfere with the site, attempt to bypass security, use automated traffic to manipulate advertising or copy site content in a way that violates applicable rights.</p><h2>Games and availability</h2><p>Games are provided on an “as available” basis. We may fix, change, replace or withdraw a game when necessary. We do not guarantee that every game will work on every browser, device or network.</p><h2>Intellectual property</h2><p>Gameul branding, original code, visual design and original written content belong to Gameul or its licensors. Game mechanics and third-party marks may have separate owners.</p><h2>External services</h2><p>Analytics and advertising services may be governed by additional third-party terms and privacy policies. External links, when present, do not imply ownership or endorsement.</p><h2>Responsible use</h2><p>Do not use Gameul in a way that is unlawful, abusive, fraudulent or harmful to other users, the service or advertising partners.</p><h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:business@gameul.com">business@gameul.com</a>.</p>`
});

write('404.html', `<!doctype html><html lang="en"><head>${head({ title: 'Page Not Found | Gameul', description: 'The requested Gameul page could not be found.', canonical: '/404.html', robots: 'noindex, follow' })}</head><body>${header('')}<main id="main-content"><div class="container"><section class="hero"><p class="eyebrow">404 error</p><h1>That page is not here</h1><p>The link may be outdated, or the game may no longer be available.</p><p><a class="button" href="/">Return home</a> <a class="button secondary" href="/games.html">Browse games</a></p></section></div></main>${footer()}</body></html>`);

const redirectFiles = {
  'Browser.html': '/', 'IFRAMGAME.html': '/', 'brain-teasers.html': '/categories/puzzle-games/', 'classicgames.html': '/games.html',
  'company-ranking.html': '/', 'extremepamplona.html': '/', 'featured-games.html': '/games.html', 'game-development.html': '/',
  'gamedistribution-embed-urls.html': '/', 'gamedistribution-example-urls.html': '/', 'geometry-dash.html': '/', 'index-copy.html': '/',
  'marketing-hub.html': '/', 'new-game.html': '/games.html', 'share-component.html': '/', 'snakes.html': '/', 'top-games.html': '/categories/popular-games/',
  'games/Mancala/index.html': '/'
};

for (const [filename, destination] of Object.entries(redirectFiles)) {
  const destinationUrl = `${siteUrl}${destination}`;
  write(filename, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Moved | Gameul</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${destinationUrl}"><meta http-equiv="refresh" content="0; url=${destination}"><script>location.replace(${JSON.stringify(destination)});</script></head><body><p>This page has moved to <a href="${destination}">Gameul</a>.</p></body></html>`);
}

write('_redirects', Object.entries(redirectFiles).map(([filename, destination]) => `/${filename.replace(/index\.html$/, '')} ${destination} 301`).join('\n') + '\n');

write('robots.txt', `User-agent: *
Allow: /
Allow: /ads.txt
Disallow: /scripts/
Disallow: /data/
Disallow: /*.md$
Disallow: /*.json$

Sitemap: ${siteUrl}/sitemap.xml
`);

const sitemapPaths = [
  ['/', '1.0', 'weekly'], ['/games.html', '0.9', 'weekly'],
  ...activeCategories.map(category => [categoryUrl(category.name), '0.8', 'weekly']),
  ['/categories/popular-games/', '0.9', 'weekly'],
  ...Array.from({ length: fablePageCount }, (_, index) => [fableUrl(index + 1), '0.8', 'weekly']),
  ...games.filter(game => game.indexable !== false).map(game => [game.gameUrl, '0.8', 'monthly']),
  ['/about-us.html', '0.4', 'yearly'], ['/contact.html', '0.3', 'yearly'],
  ['/privacy-policy.html', '0.2', 'yearly'], ['/terms-of-use.html', '0.2', 'yearly']
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths.map(([url]) => {
  const file = url === '/' ? 'index.html' : url.endsWith('/') ? url.slice(1) + 'index.html' : url.slice(1);
  const lastmod = changedPages.has(file) ? today : previousDates.get(siteUrl + url) || today;
  return `<url><loc>${siteUrl}${url}</loc><lastmod>${lastmod}</lastmod></url>`;
}).join('\n')}
</urlset>
`);

console.log(`Built Gameul with ${games.length} published games and ${sitemapPaths.length} sitemap URLs.`);
