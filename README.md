# Demo Script Builder

Made by - Harshita Singh

> **Omnisavant Take-home Exercise — Option 1**
> Turn scraped documentation pages into a structured, editable demo script an AI agent can execute.

---

## Overview

Demo Script Builder turns a set of product documentation pages into an ordered, structured **demo script** that an AI sales agent could run live in front of a prospect — one step per feature, each with a talking point, a concrete UI action, and likely follow-up questions. A human reviewer can then reorder, edit, or delete any step in a dedicated editor, and rehearse the whole thing step-by-step before it ever goes live.

The core idea: an LLM is good at turning unstructured docs into a first draft, but a live sales demo is too high-stakes to run unreviewed — so the app's job is to make that draft **structured enough to be machine-runnable** and **transparent enough to be human-reviewable**, in the same schema.

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Provide a Gemini API key (either works, checked in this order):
cp .env.example .env.local
# then edit .env.local:
#   GEMINI_API_KEY=your-key-here
# — or skip this and just paste the key into the UI at generation time.
# Get a free key at https://aistudio.google.com/app/apikey

# 3. Start the dev server
npm run dev

# 4. Open http://localhost:3000
```

The key is only ever used server-side (in the `/api/generate` route handler) — it's never embedded in the client bundle. `.env.local` is git-ignored; `.env.example` documents the variable name only, with no real value.

**Build / verify:**
```bash
npm run build          # production build
npx tsc --noEmit        # typecheck
npx eslint src --max-warnings=0   # lint, zero warnings tolerated
```

---

## How It Works

```
docs (mock pages) ──▶ /api/generate (Gemini) ──▶ DemoScript JSON
                                                        │
                                            sessionStorage (single source of truth)
                                                        │
                                    ┌───────────────────┴───────────────────┐
                                    ▼                                       ▼
                              Editor (/editor)                      Preview (/preview)
                        reorder · edit · add/delete            step-through rehearsal,
                        export JSON                             read-only, keyboard nav
```

1. **Input** — Select from 5 mock documentation pages simulating a scraped customer knowledge base for a fictional B2B product, "AcmeSaaS."
2. **Generate** — `POST /api/generate` sends the selected pages to **Gemini 3.6 Flash** (via `@google/genai`) with a structured prompt and parses the response into a typed `DemoScript`.
3. **Store** — The generated script is written to `sessionStorage`, which acts as the single source of truth for the rest of the session (see [Architecture](#architecture) below for why).
4. **Edit** (`/editor`) — Drag-and-drop reorder, inline edit of every field, add/delete steps. Every mutation writes straight back to `sessionStorage` and flashes a "Saved" indicator — there's no separate save step.
5. **Rehearse** (`/preview`) — A full-screen, one-step-at-a-time view with a progress bar, dot navigation, and ← → keyboard support, so a human can walk through exactly what the agent would say and do before it's used live.
6. **Export** — Download the current script as clean JSON at any point from the editor.

---

## Architecture

```
src/
├── app/
│   ├── page.tsx                 <- Home: doc selector + generate form
│   ├── layout.tsx               <- Root layout, next/font, SEO metadata
│   ├── globals.css              <- Design system (tokens, buttons, badges, etc.)
│   ├── editor/page.tsx          <- Script editor (drag-drop, add/delete/edit)
│   ├── preview/page.tsx         <- Step-through rehearsal mode
│   └── api/generate/route.ts    <- POST /api/generate — LLM proxy
├── components/
│   ├── ScriptStep.tsx           <- Single step card (display + controls)
│   └── StepEditor.tsx           <- Modal edit form for a single step
└── lib/
    ├── schema.ts                <- TypeScript types — single source of truth for the data model
    ├── mock-docs.ts             <- 5 mock scraped documentation pages
    ├── generate.ts              <- Prompt builder + Gemini call + response parser
    └── session-script.ts        <- Reactive sessionStorage read/write (useSyncExternalStore)
```

**Tech stack:** Next.js 16 (App Router), TypeScript, React 19, vanilla CSS Modules, Google Gemini 3.6 Flash via `@google/genai`. No database, no auth, no heavy UI library — intentionally minimal for the scope of this exercise.

**Why `sessionStorage` + `useSyncExternalStore` instead of a client-only React state tree:** the editor and preview are separate routes, and the script needs to survive navigation between them without a backend. Rather than pass state through the router or duplicate it in two places, `sessionStorage` is treated as the actual source of truth — reads are reactive via `useSyncExternalStore` ([`src/lib/session-script.ts`](src/lib/session-script.ts)), and every edit writes straight back to it from the event handler that caused it. This also sidesteps the classic SSR/hydration flash you'd get from reading `sessionStorage` in a `useEffect` after mount, since `useSyncExternalStore` is specifically designed to reconcile a server snapshot (`null`, since there's no `sessionStorage` at build time) with the real client value without a visible flicker.

**Why the API key has two entry points:** it can be typed into the UI per-request (useful for a quick demo with no setup) or read from `process.env.GEMINI_API_KEY` server-side (useful for a deployed instance). The UI-provided key always wins if present; the code never returns or logs the key either way.

---

## Data Model

The canonical `DemoScript` schema lives in [`src/lib/schema.ts`](src/lib/schema.ts). An agent runtime would iterate `steps[]` in order, dispatch `step.action`, speak `step.talking_point`, and be ready to answer `step.anticipated_questions`.

```json
{
  "id": "uuid-v4",
  "title": "AcmeSaaS Product Demo",
  "product": "AcmeSaaS",
  "created_at": "2026-01-15T10:00:00Z",
  "updated_at": "2026-01-15T10:05:00Z",
  "metadata": {
    "sources": [
      { "url": "https://docs.acmesaas.com/...", "title": "Getting Started", "scraped_at": "..." }
    ],
    "generated_by": "gemini-3.6-flash",
    "schema_version": "1.0"
  },
  "steps": [
    {
      "id": "uuid-v4",
      "order": 1,
      "title": "Introduce the Platform",
      "talking_point": "AcmeSaaS gives your revenue team a real-time view of every deal...",
      "action": {
        "type": "navigate",
        "target": "/dashboard",
        "description": "Navigate to the main pipeline dashboard"
      },
      "source": {
        "url": "https://docs.acmesaas.com/getting-started/overview",
        "section": "Key Concepts",
        "excerpt": "AcmeSaaS is a revenue intelligence platform..."
      },
      "anticipated_questions": [
        "How does this differ from Clari?",
        "Does this replace our CRM?"
      ],
      "duration_estimate_seconds": 45,
      "tags": ["key-feature"]
    }
  ]
}
```

### Why this shape

- **`action.type` is a closed enum, not free text** — `navigate | click | highlight | scroll | type | show | wait`. This is the single most important agent-facing contract in the schema: a runtime can `switch` on it directly instead of parsing natural language to figure out what to *do*. `action.target`/`action.description` carry the specifics.
- **`source` is carried on every step** — every step traces back to the exact doc URL, section, and excerpt it was derived from. This is what makes the editor trustworthy for a human reviewer: you can always check a claim against its origin instead of taking the LLM's output on faith.
- **`tags` is free-form but has known conventions** — `key-feature`, `no-action`, and `⚠️-conflict` are used by the prompt and rendered specially by the UI (see Edge Cases below), but the field stays a plain `string[]` so a reviewer can add their own without a schema change.

| `action.type` | Meaning |
|---|---|
| `navigate` | Go to a URL or named screen |
| `click` | Click a UI element |
| `highlight` | Visually highlight a component |
| `scroll` | Scroll to a section |
| `type` | Type into an input field |
| `show` | Open/reveal a panel or modal |
| `wait` | Pause for a user action |

---

## Mock Documentation, Not a Live Scraper

This exercise is scoped around the **doc → structured script → review/rehearse** transformation, not around scraping itself — so the input side uses 5 hand-written mock documentation pages ([`src/lib/mock-docs.ts`](src/lib/mock-docs.ts)) for a fictional product ("AcmeSaaS") instead of a real scraper. They're written to be realistic (headings, tables, callouts, cross-references) and deliberately include the edge cases described below, so the interesting part of the pipeline — turning messy docs into a script an agent can run and a human can trust — is fully exercised without needing network access to a real docs site.

A real version would swap `mock-docs.ts` for one of:
- **Live scraping** — fetch a docs site (e.g. via Playwright or Firecrawl), strip nav/boilerplate, and convert to clean markdown.
- **File upload** — accept exported docs directly (Markdown, HTML, PDF).
- **URL input** — user pastes a list of doc URLs, server fetches and cleans them.

None of these change anything downstream: `generateDemoScript()` only cares that it receives `{ url, title, content, scraped_at }` objects, so any of the above just needs to produce that shape.

---

## Known Edge Cases

### 1. Doc page with no clear UI action
The "Team & Admin Settings" mock page is largely a reference table (roles, audit log) with nothing to click through. The prompt instructs the model to set `action.type = "show"` and add the `no-action` tag for sections like this. The editor surfaces it with a **"No UI Action"** badge so a reviewer knows the step is conceptual and may need a custom action added by hand.

### 2. Conflicting information across pages
The "Deal Risk" mock doc explicitly notes that deals synced from two CRMs simultaneously can show inconsistent risk scores — which contradicts the general promise of accurate scoring made elsewhere. The prompt instructs the model to flag both affected steps with the `⚠️-conflict` tag and note the conflict directly in the talking point, rather than silently picking one version of the truth. The editor renders these with a red left border and a "Conflict" badge so they're impossible to miss during review.

### 3. Single-step scripts
The preview's progress bar is computed as `current / (totalSteps - 1)`, which is `0/0` for a one-step script. This is guarded explicitly (`src/app/preview/page.tsx`) so a single-step script renders a full bar instead of `NaN%`.

### 4. LLM JSON parse failure
`src/lib/generate.ts` strips markdown code fences before parsing (models occasionally wrap JSON in ` ```json ` blocks despite instructions not to), and if `JSON.parse` still fails, the API route returns a 502 with a truncated snippet of the raw response so it's debuggable. The frontend shows a readable error instead of crashing.

### 5. Empty doc selection
The frontend blocks submitting with zero docs selected. At the API level, an empty or omitted `docIndices` array is treated as "use all docs" (the default), so it doesn't error there — a 400 only fires if every index supplied is out of range and none resolve to a valid doc.

---

## Design Decisions and Trade-offs

| Decision | Rationale |
|---|---|
| **`sessionStorage` instead of a database** | Zero setup friction for a take-home exercise; the exported JSON is the durable artifact. |
| **API key: UI input with an env-var fallback** | Lets a reviewer run it with zero config (paste a key in the browser) while still supporting a normal server-side deployment (`GEMINI_API_KEY`). Never stored client-side, never logged. |
| **Mock docs instead of a real scraper** | Keeps the exercise focused on the doc→script transformation and review flow; a scraper is a separable, swappable input adapter (see above). |
| **Flat file structure** | Fewer than 15 source files, intentionally — the whole app is readable in one pass. |
| **CSS Modules + vanilla CSS** | Zero runtime overhead, no utility-class soup, full control over the design system via CSS custom properties. |
| **`@google/genai` over the older `@google/generative-ai`** | The latter is Google's officially deprecated SDK (maintenance frozen since Nov 2025); newer models aren't guaranteed to work reliably through it. |

---

## What I'd Do Differently With More Time

1. **Real scraper / ingestion adapter** — Playwright or Firecrawl for live URLs, plus file-upload support, feeding the same `{ url, title, content, scraped_at }` shape `generateDemoScript()` already expects.
2. **Persistent storage** — SQLite (via Drizzle) or Postgres to save multiple scripts, version history, and reviewer comments, instead of a single `sessionStorage` slot.
3. **Agent integration hook** — A `POST /api/scripts/:id/run` endpoint emitting steps as Server-Sent Events, so a LiveKit-based voice/browser agent could consume a reviewed script directly instead of this being a purely offline artifact.
4. **Streaming generation** — Use Gemini's streaming API so steps appear incrementally as they're generated instead of waiting for the full response.
5. **More reliable conflict detection** — A second LLM pass that extracts and compares discrete facts across docs, rather than relying on the model to self-identify contradictions in one pass.
6. **Richer action schema** — A `selector` field (CSS/XPath) alongside the human-readable `target`, so a browser-automation agent could act on a step directly instead of a human mapping `target` to a real element first.
7. **Multi-script dashboard** — Browse, compare, and fork scripts across products/versions.
