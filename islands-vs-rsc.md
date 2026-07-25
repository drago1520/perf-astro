# Astro Islands vs React Server Components — top 3 practical diffs

80/20 for someone picking Astro+React to escape Next bundle size + dev/prod slowness.

---

## 1. Default output: static HTML vs server-rendered React tree

**Island:** page renders to plain HTML. Zero JS baseline. You opt _into_ JS per component with `client:*`. Nothing interactive ships nothing.

**RSC:** server components render on server, but the app still boots a React runtime on the client to stitch server + client components and stream. Framework baseline JS ships on (nearly) every route even if no `"use client"`.

**Impact:** this is the bundle-size win. Astro static page = a few KB HTML. Next route = ~80–100KB+ JS floor before your code. Directly fixes your #1 Next pain.

```astro
<Card />                 <!-- 0 JS -->
<Cart client:visible />  <!-- JS only when scrolled into view -->
```

---

## 2. Data fetching model: build/request-time frontmatter vs async server components

**Island:** fetch in `.astro` frontmatter (runs server-side only), pass data down as props. Simple, one place, no client waterfall. But props crossing into an interactive island must be **JSON-serializable** — no functions, no live DB handles.

**RSC:** any server component can be `async` and `await` data inline, deep in the tree. Composable server-side data + streaming + Suspense. More powerful for nested/dynamic data, more moving parts.

**Impact:** islands = dumber, faster to reason about, faster dev server (Vite, near-instant HMR — fixes your dev slowness). RSC = more capable for app-shaped data, heavier mental + runtime cost.

```astro
---
const posts = await db.posts.findMany();  // server only
---
<PostList posts={posts} client:idle />     <!-- posts must serialize -->
```

---

## 3. Interactivity boundary: isolated island vs server/client graph

**Island:** each `client:*` component is an **isolated** hydration root. No shared React context _between_ islands by default. Great for mostly-static pages (blog, marketing, docs, commerce). Bad fit for heavily-stateful SPA where everything shares state.

**RSC:** one continuous tree. Server + client components interleave, context flows, client components nest freely. Better for app-like UIs (dashboards, editors) where global state is everywhere.

**Impact:** decides fit. Content-heavy, islands of interactivity → Astro wins hard. App-heavy, shared client state everywhere → RSC/Next less friction.

---

## Verdict

| Want | Pick |
|---|---|
| Small bundle, fast dev/prod, content-heavy + React sprinkles | **Astro islands** |
| Async server components, streaming, app-wide client state | **RSC / Next / Waku** |

Your stated pain (bundle size, dev+prod speed, still React) → **Astro islands**. Real RSC not available in Astro; don't pick Astro expecting `use server` / async server comps.
