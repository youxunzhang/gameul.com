# Gameul SEO implementation brief

## December 28, 2026 release

The English catalogue now has 335 entries in 21 categories. The sitemap
contains 269 eligible URLs. The 16 additions include two Gameul word games
and 14 guides with play links to Poki. The source URL and check date for
each external listing are in `data/games.json`.

These are editorial priorities for Google Search. The earlier Search Console
screenshots identify landing pages but provide no query rows or volume data.

| Priority | Candidate queries | Player goal and page decision | Evidence |
| --- | --- | --- | --- |
| P0 | free word games online, untimed word games | Refresh [Word Games](/categories/word-games/) to compare the three on-site puzzles with four external games. | The category received a click in the supplied report and previously offered one choice. |
| P0 | free word search, 10x10 word search | Keep [Word Search](/games/word-search/) at its existing address. Explain grid size, eight targets and touch controls. | Click in the supplied report and verified game rules. |
| P0 | word scramble with clues, unscramble letters game | New [Word Scramble](/games/word-scramble/) for players who want an anagram puzzle with no timer. | Distinct task using every tile once. |
| P0 | missing vowels game, fill in the vowels | New [Missing Vowels](/games/missing-vowels/) for English spelling practice. | Fixed consonants and reusable vowel keys. |
| P1 | four player keyboard games, party games online | Refresh [Party Games](/categories/party-games/) with shared-device and online choices. | Verified keyboard groups in Stickman Crazy Box and local play in Tag 2. |
| P1 | design a dress game, runway dress up games | Refresh [Dress Up Games](/categories/dress-up-games/) with links to the dress editor and runway game. | Two existing listings before this release. |
| P1 | tower defense browser games, turn based strategy | Refresh [Strategy Games](/categories/strategy-games/) with play guides alongside community projects. | Previously only community listings. |

After deployment, compare equal 28-day windows for these URLs in Search
Console. Separate page impressions and clicks from indexing status. Check
the exclusion reason for each affected URL before changing its canonical.

## Earlier implementation notes from December 22, 2026

Super Mario Bros now has a dedicated `/games/super-mario-bros/` page with a
click-to-load provider player, original controls, FAQ and source attribution.
Homepage, Arcade and catalogue links expose the page to crawlers. The generated
sitemap contains 221 eligible URLs, including the Maze collection below.

The Maze Game navigation links to `/categories/maze-games/` and five distinct
scene guides. The supplied start file is an alias for Dad's Maze, retained as
a Start journey button rather than an additional indexed copy. The shared raw
game engine and its entry aliases use `noindex, follow`, while each guide has
its own title, description, controls, FAQ, canonical and game entity.

## Evidence and limits

The site targets English-speaking browser-game players and Google organic search.
The intended action is to read controls and start a game, either on Gameul or on
the clearly identified provider page. No search-volume or keyword-difficulty data
was supplied; priorities below are editorial estimates, not measured demand.

The supplied Search Console screenshots show separate reporting periods:

| Report | Observed values |
| --- | --- |
| Search performance, 3 months | 9 clicks; 276 impressions; 3.3% CTR; average position 13.3 |
| Insights, past 28 days | 7 clicks; 226 impressions |
| Insights landing pages, past 28 days | Homepage 5 clicks; Talking Tom Gold Run 2; Puzzle category 1; Word category 1; Word Search 1 |
| Page indexing, last updated November 30, 2026 | 21 indexed; 40 not indexed; four reasons not expanded |

The page cards and report totals are recorded as displayed; they are not added
or reconciled across report scopes. The screenshots do not expose query rows,
country/device segments, or the names and affected URLs of the four exclusion
reasons. Those causes remain unverified. A redirect or an alternate canonical
can be an expected exclusion, so the count alone is not a list of errors.

Read-only production checks on December 6 confirmed HTTP 200 for the homepage,
robots.txt, sitemap, Puzzle category and Talking Tom page. The removed 2048 page
returned HTTP 404. The live sitemap had 50 URLs before this local revision.

## Keyword and page decisions

| Priority | Intent cluster (candidate terms, not measured queries) | Page | Action and rationale |
| --- | --- | --- | --- |
| P0 | free online games; browser games | `/` | Refresh crawlable category links and show ten new picks with a link to the complete collection. Homepage already receives clicks. |
| P0 | talking tom gold run controls; how to jump and slide | `/games/talking-tom-gold-run/` | Refresh title, description and mobile/keyboard FAQ. Existing clicked page; guide accurately leads to Poki. |
| P0 | free online puzzle games; logic games online | `/categories/puzzle-games/` | Refresh duplicate title wording, game-selection advice and provider explanation. Existing clicked category. |
| P1 | word games online; word search online | `/categories/word-games/`, `/games/word-search/` | Preserve URLs and the working game. Give the category distinct selection guidance without duplicating the game instructions. Both receive clicks. |
| P1 | parkour games; obby games; endless runners | `/categories/parkour-games/` | Refresh the same canonical category; distinguish manual platformers from automatic runners. Add Rainbow Obby and Slime Keyboard Escape. |
| P1 | racing games; bike games | `/categories/racing-games/` | New populated category with vehicle-selection advice; add Stunt Bike Extreme. |
| P1 | soccer games; table tennis games | `/categories/sports-games/` | New populated category; add Soccer Skills 2 World Cup and Ping Pong Go. |
| P1 | party games; local multiplayer games | `/categories/party-games/` | New category explaining shared-keyboard versus online-room play. Tag is labelled desktop-only. |
| P2 | simulation games; action games; arcade games; coloring games | Matching named category pages | New populated browsing pages with category-specific guidance and links to the actual games. |
| Exclude | 2048; global top-game rankings; unblocked-policy bypass terms | No new landing page | Keep 2048 removed. Do not invent a global rank or promise access past network restrictions. |

## Changes implemented locally

- Ten new, distinct games, each with provider cover, developer attribution,
  controls, specific instructions and tips, device information and a play link.
  Sources are the corresponding game pages linked in `data/games.json` and
  Poki's popular list: https://poki.com/en/popular.
- `data/categories.json` defines all 12 populated gameplay categories. Eight
  additional gameplay types and Creative gain pages beyond the three original
  gameplay categories. The separate Popular collection remains available.
- Home and catalogue expose static category anchors. Each game links back to
  its actual category and uses the same category in BreadcrumbList data.
- Category pages contain ItemList, CollectionPage and breadcrumb data, plus
  unique guidance. Titles no longer repeat the same free/online phrase twice.
- Mobile badges and device descriptions use `mobileSupported`; Tag is not
  advertised as playable on phones. Outbound play is identified explicitly.
- Homepage initially displays ten recent popular picks and links to the full
  collection, keeping the first view shorter and loading key images eagerly.
- Sitemap includes only canonical public pages, including every populated
  category. Removed 2048 and redirect pages remain excluded.
- Last-modified dates change only when generated page content changes. A repeat
  build preserves dates; priority/changefreq tags were removed because Google
  ignores them. Generated HTML and sitemap must be committed together.
- Checks cover every category, canonical URL/path consistency, complete sitemap
  coverage, duplicate sitemap entries, category membership and device claims.

## Deployment and next Search Console checks

These changes are local until deployed through the site's existing hosting flow.
Do not treat a successful local build as a production deployment or reindexing.

After deployment, confirm `/sitemap.xml` and the new category URLs return 200,
and inspect representative pages with URL Inspection. Check the four exclusion
reason names and their affected URLs before choosing an indexing fix. Submit or
refresh the sitemap in the existing property if necessary; no Search Console
submission was performed during this code change. Keep genuine 404s for removed
content and preserve appropriate redirects/canonicals instead of forcing every
known URL into the index.

For the next review, export query-by-page clicks, impressions, CTR and position
for a consistent period. Prioritize relevant queries with impressions and
positions roughly 4–20 only when the exported rows support that decision. No
ranking or indexing improvement is claimed from the code changes alone.

## December 11 additions and usability update

The supplied Search Console email, dated December 10, reports **20 clicks in
28 days** for gameul.com. It supplies no impressions, CTR, query rows or indexing
breakdown for that period. This is a separate milestone; it does not establish
which changes caused the clicks or resolve the four earlier exclusion reasons.

Ten more games were selected from Poki's current popular list and checked against
their individual provider pages on December 11. The local catalogue now has
60 published games and the curated popular collection has 40 entries. This is
not a measured worldwide top-40 ranking. Every new page has a local cover,
provider/developer attribution, original summary, controls, tips, FAQ and a
clearly labelled link to the provider.

| Estimated priority | Candidate intent cluster | Canonical page/action | Player path |
| --- | --- | --- | --- |
| P1 | basketball stars controls; penalty shooters 2 how to play | New guides at /games/basketball-stars/ and /games/penalty-shooters-2/; refresh Sports category | Choose solo or local play, read controls, open Poki |
| P1 | hill climb racing lite controls; cars racing masters | New guides for both titles; refresh Racing category | Choose terrain balance or racing, then open provider |
| P1 | longcat puzzle tips; hexellent how to play; chess pro puzzles | New title guides; refresh Puzzle category | Read the goal and input method before playing |
| P2 | vortellas dress up game; color artist online; blast buddies controls | New title guides; refresh Dress Up, Creative and Action | Match fashion, coloring or online action intent |
| P1 | mobile browser games; desktop games | Device filter on /games.html, with existing category and search filters | Share a filtered catalogue URL without creating another landing page |

These priorities are editorial estimates based on current provider-list inclusion
and fit with populated categories. No keyword volumes or difficulty scores were
measured. Title modifiers describe the actual guide content; no new URLs are
created for near-identical keyword variations.

- Search text, category and device persist in query parameters. Reload and
  browser back restore the chosen filters; Clear filters returns the full list.
- Query/filter URLs retain the /games.html canonical and stay out of the sitemap.
  Category pages remain the static, crawlable category destinations.
- The catalogue search appears before the separate category directory, giving
  phone users quicker access to search. Search forms use a standard GET action;
  client-side filtering still requires JavaScript.
- Related-game links use category and shared gameplay tags, excluding generic
  popular/online tags. A page never recommends itself.
- All game guides expose direct Play options, How to play, Controls and Tips
  anchors, with space for the sticky header when jumping to a section.
- Validation now rejects duplicate catalogue IDs/slugs/URLs, duplicate HTML IDs
  and broken same-page section links, in addition to prior checks.

Local build and check: **80 public pages, 60 games, 79 sitemap URLs**. A repeat
build preserved sitemap contents and dates. Browser checks covered combined
search/category/device filtering, empty results, clear, reload, browser back,
Chinese-tag search, and responsive catalogue/game pages. These results apply to
the local build; no production deployment or Search Console submission occurred.

## December 12 SEO corrections and additions

The local catalogue now contains **70 games**, with **50 curated popular picks**,
90 public HTML pages (including the noindex 404 page), and 89 sitemap URLs.
Direct HTTP requests on December 12 found the production sitemap still had
50 URLs; robots.txt, the sitemap, Puzzle category and Talking Tom page returned
200. The production pages are not evidence that these local changes are live.
The supplied 20-click email remains the latest user-provided performance data;
no newer Search Console export or exclusion-reason details were available.

### Changes that address observed issues

- Fixed a mismatch between homepage content and its ItemList markup: the old
  homepage schema listed the full catalogue while only selected cards were
  displayed. It now lists exactly the distinct games visible on the homepage.
  The complete list remains on the catalogue page.
- Linked each WebPage or CollectionPage to the same WebSite and Gameul publisher
  identities. Game guides link their page entity to the actual VideoGame entity;
  breadcrumbs and displayed lists receive stable IDs. FAQ markup must match the
  visible questions and answers. No ratings or player counts were invented.
- Refreshed the summaries of all 12 gameplay categories and 12 existing game
  guides, including Subway Surfers, Master Chess, Level Devil, Monkey Mart and
  Drive Mad. Titles identify controls, modes or tips available on the page, and
  summaries explain the actual game and provider play path.
- Added ten distinct provider-linked guides: Speedway Racing, Blumgi Zoo,
  My Super Tiny Gas Station, Real Bus Driving, Jelly Fruit Merge, Snake vs Worms,
  Nails DIY: Manicure Master, Decor Life, Toy Repair Shop and Soccer Skills
  Champions League. Each source listing was checked December 12; that date is
  displayed on the new guide. This checks provider information, not an end-to-end
  play session inside each external game.
- Added page-specific social image descriptions. Existing canonical URLs,
  filtered-catalogue canonical handling and genuine 404 behavior are preserved.
- Requested 640×400 JPEG covers from the provider CDN instead of the larger
  source covers. The ten new files total 375,810 bytes, down from 2,699,737 bytes
  for the initial downloads (86% fewer image bytes). This measures asset size,
  not a measured Core Web Vitals or ranking improvement.

### Keyword-to-page decisions

Priorities are estimated editorial opportunities from provider popular-list
inclusion and existing category fit; no search-volume or ranking data was used.

| Priority | Candidate cluster | Page decision | Useful difference |
| --- | --- | --- | --- |
| P1 | level devil controls; drive mad balance; subway surfers keyboard | Refresh existing title guides | Specific inputs and gameplay decisions, same canonical URLs |
| P1 | speedway racing nitro; real bus driving gears | New title guides in Racing and Simulation | Explain boost versus gear/parking controls |
| P1 | blumgi zoo merge; jelly fruit merge tips | Separate new guides in Puzzle | Drag matching animals versus dropping fruit into limited space |
| P2 | gas station simulator browser; toy repair game | New title guides; refresh Simulation/Creative selection guidance | Customer-task flow versus restoring a toy |
| P2 | decor life online; nail art browser game | New guides in Creative | Room organization versus painting and decorating nails |
| P2 | soccer skills champions league controls; snake vs worms boost | New title guides in Sports and Arcade | Drag/release ball control versus steering/boosting |
| Exclude | duplicate keyword landing pages; provider ratings copied as Gameul reviews | No new pages or review markup | Keep one canonical guide for each distinct game |

### Validation and remaining work

Build and checks pass for 90 public pages, 70 games and 89 sitemap URLs. Checks
now compare every ItemList against actual card URLs and positions, detect orphan
pages via crawlable links from the homepage, reject duplicate descriptions,
check indexing directives and validate page/game/publisher and visible FAQ
consistency. A negative regression check deliberately added an undisplayed game
to the homepage schema; the checker rejected it, then the original file was
restored. Repeat builds preserve the sitemap, and all ten new JPEG dimensions
were verified. Existing browser filters were not changed in this revision.

No production deployment or Search Console submission was performed. After the
existing hosting deployment, check the 89-URL sitemap and representative new game
URLs, then examine the four actual exclusion reasons in Search Console. Code
changes alone do not establish that Google has recrawled, indexed or reranked a
page. Google may choose snippet text from visible content instead of the supplied
meta description.

## December 16 requested independent games

Added the user's six requested titles and follow-up Little City: Saltline,
Starry Nightrider, Uno com Escada, CROSSTOWN, Oil paint, Orrow and Little City.
Orrow and Oil paint appeared in both messages and were added only once.
The catalogue now has 77 games, 97 public HTML pages and 96 sitemap URLs.

A separate New & Independent Games collection exposes these seven titles on the
homepage. They do not receive an invented popular-list rank. Every entry has a
canonical guide, local cover, English description, Chinese search tags, controls,
FAQ and the exact source play link supplied by the user. Source listings were
checked December 16. The homepage ItemList includes these visible cards.

Saltline and Uno reached their playable scenes during browser checks; their
covers are captured game views. The other five covers come from their source
websites' social images. CROSSTOWN's start panel and controls were inspected,
but its large city download was not completed. Oil paint is described as a
walkable visual demo, and CROSSTOWN as an unfinished preview.

Saltline's controls list touch support and Little City's official page lists
phones and tablets. Mobile support for Starry Nightrider and Orrow remains
unverified: those entries use null, explain the uncertainty, and appear under
Any device rather than asserting mobile or desktop-only support. Unknown
creators are omitted from author markup; confirmed individual creators use
Person instead of Organization. Orrow notes that saved Moments require signing
in on Spawn.

Validation: all seven source URLs returned HTTP 200; generated source buttons
retain their exact destinations. Local desktop/mobile checks found no homepage
overflow or broken loaded covers. Chinese-tag search found Oil paint and search
for Orrow returned one entry. No production deployment was performed.

## December 16 bulk community catalogue expansion

The user authorized adding all 210 remaining links from the extracted community
snapshot. All 210 are now published as distinct local detail pages, bringing the
catalogue to **287 entries**. Games and non-game 3D projects are labelled by kind.
New Strategy and 3D Experiences categories keep the different formats clear.

The community collection at /collections/fable-games/ includes all 217 source
projects, including the seven already present. It has ten static pages of up to
24 cards, self-referencing canonicals, unique page titles and descriptions,
ItemList data and crawlable page-number links. The homepage links to the
collection and all detail pages remain discoverable from the catalogue and
categories. No query-string pagination is used for this collection.

### Source verification and limits

The final HTTP audit recorded 187 responsive source pages, 20 generic or
unverified page identities, one HTTP 429 response and two network failures.
These are HTTP/page-information checks, not a claim that every game was played
or that a previously failing URL is permanently unavailable. Repository/article
links are identified as project pages rather than claiming an embedded game.

Original site summaries and any control hints found in page text are attributed
to their sources. The import does not invent key bindings, prices, device support,
ratings or an author. Directory creator handles are labelled as directory
attributions. The 97 available source covers are used with recorded image URLs;
113 entries use labelled, locally generated SVG title covers rather than a fake
game screenshot. The import script caches its source audit for reproducibility.

### Indexing decisions

106 of the new entries have a responsive project page and a distinct descriptive
source synopsis. They allow indexing. The other 104 entries remain fully
accessible but use noindex, follow while identity, access or descriptive content
needs review; they are omitted from the sitemap. Synopsis-length and boilerplate
checks are local editorial screening heuristics, not Google requirements or a
prediction that a page will be indexed. Every indexed page still benefits from
manual review and more original game-specific guidance.

The complete site has **319 public pages**, of which **214 canonical URLs** are
in the sitemap. These totals include collection/category pages and the existing
404 page. Independent URLs, useful unique content, static internal links and a
sitemap support discovery; they do not guarantee that Google will crawl or
index every URL. The existing 2048 removal remains in place.

### Validation

Build and checks passed for 319 pages and 287 entries. Checks cover duplicate
metadata, unique URLs/IDs, indexing directives, sitemap exclusion of noindex
pages, source links, schema consistency and crawlable paths from the homepage.
The collection's ten pages cover its 217 entries exactly once. Browser checks
covered first/last collection pages, representative indexed and noindex detail
pages, Chinese-tag search, clearing filters to all 287 entries, and mobile
collection/detail layouts without horizontal overflow. No production deployment
or Search Console submission was performed.

Review data: data/research/fable-source-audit.json,
data/research/fable-import-report.json and data/research/fable-review-needed.csv.

## Primary references

- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls

- https://poki.com/en/popular
- https://developers.google.com/search/docs/appearance/title-link

- https://developers.google.com/search/docs/appearance/snippet
- https://developers.google.com/search/docs/appearance/structured-data/sd-policies

- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
