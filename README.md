# news-api

A developer portal for [pranav256/news-api](https://github.com/pranav256/news-api), with a dedicated [24x7 reader](https://24x7.vercel.app) for reading and saving stories.

The hero includes a native WebGPU point globe with pause/resume. It pauses offscreen, uses an SVG fallback when the GPU is unavailable, and stays static with reduced motion enabled.

[Live website](https://news-api-live.vercel.app) · [Reference reader](https://24x7.vercel.app) · [Data repository](https://github.com/pranav256/news-api)

## Development

Requires Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

```sh
npm run typecheck
npm run build
npm start
```

Run the browser checks against a production build:

```sh
npx playwright install chromium
npm run build
npm run test:e2e
```

The checks use isolated browser contexts and explicit local feed fixtures; no connection to public feeds is required. Failure-state checks deliberately block requests. Live visual checks use the public endpoints separately.

## Architecture

Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4. Native buttons and keyboard-accessible tabs handle the workbench. Newsreader, Inter and JetBrains Mono are bundled locally. The page and metadata are statically generated; no application server, proxy, credentials or database is needed for news fetching.

The browser reads public JSON directly from `raw.githubusercontent.com`. An external hourly scheduler dispatches the collection workflow in the data repository. It deduplicates article URLs and commits the resulting JSON. Failed refreshes retain the last successful files. Dispatch, runner and CDN delays can affect freshness.

| Resource           | Path relative to the data repository        |
| ------------------ | ------------------------------------------- |
| Standard news      | `/{country}/{category}.json`                |
| Combined top stories | `/{country}/all.json`                     |
| News with metadata | `/data/{country}/{category}_headlines.json` |
| Feed health        | `/data/status.json`                         |

Countries: `in`, `us`, `gb`, `ca`, `au`. Sections: general, business, technology, science, health, sports and entertainment. The default `all` feed combines those sections. Both standard and rich formats support it, for 40 selectable feeds.

## Reading and building

- Country, category and response format are reflected in the URL and support browser Back/Forward. URL restoration completes before the first news request.
- Reading, searching stories and saving a reading list live in the dedicated 24x7 app. The portal retains its feed workbench and health explorer.
- Editorial exclusions omit entire stories; publisher headlines are never rewritten.
- Endpoint links and cURL, JavaScript, Python and Go examples follow the selected feed.
- The API playground includes a copyable live JSON preview of the first visible article. Original response counts are preserved; the complete endpoint remains available.
- Health reads the manifest every minute while the page is visible. News is checked every two minutes. These checks do not trigger the upstream workflow.
- Missing metadata remains unavailable. Partial runs, retained feeds, stale manifests and network failures have separate states.
- Requests are cancellable, time out after 15 seconds and ignore superseded responses.
- Theme choice is saved locally, defaults to the system preference and is applied before rendering. Light mode shares the reader's darker Beige Paper at the user's confirmed 100% photographic crumpling, with black ink and the retained project fonts. Dark mode uses the selected near-black photographed paper; the 24×7 reader's dark direction remains pending. Material credits are in `public/ASSET-LICENSES.txt`. The portal omits the promotional eyebrow and date strip; zero or unavailable retained-feed counts are omitted from the health overview.

## Project structure

- `app/`: page, site.css tokens and layouts, local font loading and metadata.
- `components/`: code examples, health, navigation and the news mark.
- `components/ui/`: reusable editorial components adapted from [Better Design](https://better-design.com/design-systems/cream-editorial), retaining the project's Lucide icons.
- `hooks/use-resource.ts`: client fetching and refresh lifecycle.
- `lib/news.ts`: validated response types, endpoint construction and code examples.
- `tests/`: browser checks for feed synchronization, clipboard, responsive navigation, theme persistence and network recovery.

## Deployment

Vercel builds `main` with `npm run build`. No environment variables are required. The canonical website is `https://news-api-live.vercel.app`.

Article text and photography belong to their original publishers. External links open the original reports; publisher access restrictions may apply. Fonts are distributed under their included open font licenses.

## Author

Built by **Pranav PK** (`@pranav256`) — [Portfolio](https://pranav256.vercel.app) · [GitHub](https://github.com/pranav256)
