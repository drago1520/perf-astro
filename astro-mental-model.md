# Astro mental model — what to use when

Escaping Next (bundle size + dev/prod speed), keeping React.

## Decision table

| Need | Use | JS shipped |
|---|---|---|
| Static HTML | `.astro` component | 0 |
| Run server code / DB fetch → render HTML | `.astro` frontmatter (default, server-only) | 0 |
| Client interactivity (state, onClick, effects) | React island `client:*` | react + comp |
| **Defer** slow/personalized server chunk — fallback now, render out-of-band, own cache/request | Astro **Server Island** `server:defer` | 0 (own request) |

## Key correction

Plain `.astro` frontmatter **already runs on the server** and can query the DB directly. You do **not** need Server Islands just to fetch data or run server code.

- **"Server component" (run server code, hit DB) = normal `.astro` frontmatter.** Free, default.
- **Server Island = special `.astro`** — same server power, but rendered *separately / deferred*. Reach for it only when the chunk is:
  - slow (don't block page) →`server:defer` + fallback slot
  - personalized on an otherwise-cached page
  - independently cacheable
- **Static = `.astro`** (no `client:*`).
- **Interactivity = React island** (`client:load` / `client:idle` / `client:visible` / `client:only`).

## Patterns

Server fetch → static HTML (0 JS):
```astro
---
import { getPosts } from '../lib/db';
const posts = await getPosts();   // server only
---
<ul>{posts.map((p) => <li>{p.title}</li>)}</ul>
```

Server fetch → interactive React island (props must be JSON-serializable):
```astro
---
import PostList from '../components/PostList.tsx';
import { getPosts } from '../lib/db';
const posts = await getPosts();
---
<PostList posts={posts} client:load />
```

Server Island — defer slow chunk, page streams immediately:
```astro
<SlowWidget server:defer>
  <p slot="fallback">loading…</p>
</SlowWidget>
```

## Rules

- Fresh-per-request data → needs SSR adapter (`bunx astro add node`) + `export const prerender = false`. Static build freezes data at build time.
- Props crossing into `client:*` island get serialized into HTML (view-source). No secrets, no functions, no class instances. Dates → `.toISOString()`.
- DB module = server-only. Never import into a `client:*` component (leak / build error). Keep DB imports in `.astro` frontmatter or server islands.
- No `client:*` → 0 JS. Only pay JS where you opt in.
