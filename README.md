# Gameul

Gameul is an English-language static HTML5 game site for `https://gameul.com`.
The catalogue includes self-hosted originals, provider embeds and external game
guides linking to Poki and CrazyGames. External-link games open on the provider
website rather than being hosted or embedded by Gameul.

## Local development

The project has no third-party runtime dependencies. Node.js is used only to
generate and validate static pages.

```bash
npm run build
npm run check
```

To preview the generated site:

```bash
python -m http.server 8000
```

Then open `http://127.0.0.1:8000/`.

## Content architecture

- `data/games.json` is the canonical game catalogue.
- `data/categories.json` defines populated category pages and their selection guides.
- `scripts/build.mjs` generates the homepage, catalogue, category pages, game
  detail pages, redirects, `robots.txt`, and `sitemap.xml`.
- `assets/js/game-runtime.js` contains the self-hosted game engines.
- `assets/css/site.css` contains the shared responsive design system.
- `scripts/check-site.mjs` validates required metadata, structured data, local
  links, thumbnails, JavaScript syntax, `ads.txt`, and sitemap coverage. It also
  checks unique descriptions, crawlable paths from the homepage, entity links,
  visible FAQ text and exact agreement between list schemas and displayed cards.

Add or update games in `data/games.json`, then run the build and check commands.
Only records with `status: "published"` are included on public pages.
Parkour games also appear in the homepage collection and at
`/categories/parkour-games/`. Add them with `category: "Parkour"`; use
`gameType: "external-link"` and a clean `externalUrl` for provider game pages.

`data/collections.json` also has `newPicks` for the homepage’s New & Featured
Games section. This collection is separate from the sourced popular list.
Game records may use `mobileSupported: null` with `deviceSupportText` when touch
support is unverified, and `developer: null` when no creator is confirmed.
Unknown device support is shown only with Any device.

Super Mario Bros uses `gameType: "provider-iframe"` at
`/games/super-mario-bros/`. Its click-to-load player embeds only the source's
game area, with `embedUrl` for desktop and `mobileEmbedUrl` for touch screens.
The mobile frame keeps the source's 528px height so its fixed-position touch
controls remain visible. The page includes the provider credit, original-site
fallback, controls and FAQ. Recheck source availability and embedding headers
when updating either URL.

## Maze Game collection

`/categories/maze-games/` is linked from the main navigation, homepage and footer.
The seven scenes have individual guide URLs and follow this order: Dad's Maze,
Cloud Vine Platforms, Neighborhood Map, Building Exploration, Baoxin's School
Day, Baoxin's Food Maze and Garden Maze.

The nine supplied HTML files are integrated into `assets/games/xiaoman-maze/`.
`index.html` runs the shared game from 花园迷宫.html. The other eight files
open their scenes in that player. 开始游戏 and 爸爸迷宫 both select `#dad`.
宝心的上学日 and 小满的上学日 both select `#school`.
The player uses the site's `avatar.png` as the default character image and
supports choosing a replacement from the player's device.

These entries use `gameType: "local-iframe"` and a scene hash in `embedUrl`.
`assets/js/local-game.js` fits the iframe to its contents and offers keyboard
focus. The raw player and its aliases carry `noindex, follow`. The collection
and all seven guide pages are included in the sitemap.

`data/collections.json` records the popular-game picks, their source and
the date checked. The selection combines entries from Poki's "Popular this week"
strip and Popular Games page, updated through December 12, 2026. It is a curated
collection, not a global popularity ranking. It powers the homepage section,
Popular filter and `/categories/popular-games/`. Game records keep their
gameplay categories. New additions appear first in the collection. New game records may include
`sourceCheckedOn` to display when their provider listing was verified.

The catalogue preserves search, category and device filters in its URL. Its
canonical remains `/games.html`; filtered URLs are not added to the sitemap.

Sitemap dates are preserved when generated page content has not changed. Commit
generated HTML together with `sitemap.xml` so future builds can compare them.
See `SEO-PLAN.md` for the Search Console evidence and remaining verification.

## Advertising and privacy

The AdSense publisher record is stored in `ads.txt`. The shared page template
loads the AdSense identifier and Google tag `G-FMXRXC30DC` once per page.
Before serving personalized ads in regulated regions, enable a suitable
Google-certified consent management platform in the AdSense account and keep
the public privacy policy aligned with the live configuration.

## Community catalogue import

`node scripts/import-fable.mjs --audit` checks the 210-link extraction snapshot
and caches public source metadata. Add `--refresh` to repeat the HTTP audit.
`node scripts/import-fable.mjs --apply` regenerates records managed by this import;
then run the normal build and check commands. Source covers are reused when
unchanged, with local labelled SVG covers as the fallback.

Imported records use `listingType: "catalogue"`. `indexable: false` keeps a
review-needed page published with `noindex, follow` and outside the sitemap.
After verifying its source and writing useful original detail, update the entry
and its indexing decision before rebuilding. The import cache and report remain
under `data/research/`, which is excluded from crawling by robots.txt.

The static Fable collection is paginated at `/collections/fable-games/` and
`/collections/fable-games/page/2/` onward, with 24 entries per page.
