# json-render + SLDS

**English** · [Español](README.es.md)

Mock up Salesforce screens in React, without LWC or an org: a [json-render](https://github.com/vercel-labs/json-render)
(0.23.2) catalog and registry built from the markup of the **SLDS** blueprints (Salesforce Lightning Design System
2.264). A model (or your own code) writes a JSON spec — record pages, list views, related lists, path, Kanban, forms and
more — and it renders as real SLDS. It also includes the pieces that let the spec build **while an LLM streams it**, as
fast as possible. It comes from a prototype that built mockups live while someone explained a process in a meeting;
only the reusable parts are here (no app, no model, no audio), and all example data is made up.

## Quick start

```bash
git clone https://github.com/jonathanleiva15/json-render-slds.git
cd json-render-slds
npm install
npm run dev     # demo gallery at http://localhost:5341
npm test        # unit tests (vitest)
```

`npm run typecheck` and `npm run build` are also available.

## Use it in your app

### 1. Install it with its peer dependencies

```bash
npm i github:jonathanleiva15/json-render-slds react react-dom @json-render/core @json-render/react zod
```

React, json-render and zod are peer dependencies, so your app and this package share one copy (a second React or
json-render context breaks rendering). `@salesforce-ux/design-system` comes with the package. You can also copy the
`src/` folder into your project instead.

### 2. Configure Vite (required)

The package ships TypeScript source (`exports` points to `src/index.ts`), so it's meant for a bundler such as Vite. Add
this to your `vite.config.ts`:

```ts
export default defineConfig({
  plugins: [react()],
  // required: the SLDS CSS uses `:nth-child(1 of .class)`, which lightningcss can't minify, so `vite build` fails
  build: { cssMinify: false },
})
```

Your `tsconfig` needs `"types": ["vite/client"]` (Vite's templates already have it), because the canvas imports the SLDS
CSS and icon sprites with `?url` / `?inline`.

**Bundle weight.** The SLDS stylesheet (about 984 kB, 119 kB gzipped) and the two icon sprites (standard and utility,
about 460 kB each) are emitted as separate assets and loaded inside the iframe when a mockup mounts; your JS bundle only
gets their URLs.

### 3. Render a screen

```tsx
import { SldsMockup, type SldsElement } from 'json-render-slds'

// A record page: header and path across the top (`header` slot), the detail in tabs, related lists on the right (`sidebar` slot)
const elements: Record<string, SldsElement> = {
  app: { type: 'App', props: { name: 'Sales' }, children: ['account'] },
  account: {
    type: 'Screen',
    props: { title: 'Account', type: 'record', object: 'Account', icon: 'account' },
    children: ['tabs'],
    slots: { header: ['header', 'path'], sidebar: ['contacts'] },
  },
  header: {
    type: 'RecordHeader',
    props: { object: 'Account', title: 'Andes Supply Co.', icon: 'account', highlights: [{ label: 'Phone', value: '+1 (415) 555-0123' }], actions: ['Edit', 'New Contact'] },
    children: [],
  },
  path: { type: 'Path', props: { stages: ['Prospect', 'Customer', 'Inactive'], current: 'Customer' }, children: [] },
  tabs: { type: 'Tabs', props: { tabs: ['Details'] }, children: ['detail'] },
  detail: {
    type: 'RecordDetail',
    props: { sections: [{ title: 'Account Information', fields: [
      { label: 'Account Name', type: 'text', value: 'Andes Supply Co.' },
      { label: 'Type', type: 'picklist', value: 'Distributor' },
      { label: 'Phone', type: 'phone', value: '+1 (415) 555-0123' },
    ] }] },
    children: [],
  },
  contacts: {
    type: 'RelatedList',
    props: { title: 'Contacts', icon: 'contact', columns: ['Name', 'Title'], rows: [['Ana Ruiz', 'Purchasing']], compact: true },
    children: [],
  },
}

export default function App() {
  return <SldsMockup spec={{ root: 'app', elements }} height={500} onAction={(label) => console.log('clicked', label)} />
}
```

Typing `elements` as `Record<string, SldsElement>` makes TypeScript check every component's props. Every element needs a
`children` array (empty for leaves); optional props (`source`, `client`, `columns`, `tone`…) can be left out. On a
`record` screen, `RecordHeader` and `Path` go in the `header` slot, the main column takes `Tabs` (child n shows in tab n),
and cards and related lists go in `sidebar` (or `left`, with `columns: 3`).

**Start from an example.** `EXAMPLES` has a ready-made spec for every component and variant:

```tsx
import { EXAMPLES, SldsMockup } from 'json-render-slds'

const recordPage = EXAMPLES.find((e) => e.id === 'record-page')!.variants[0].spec

export function Example() {
  return <SldsMockup spec={recordPage} annotations />
}
```

Available `id`s — screens: `record-page`, `list-view`, `app`, `data-dictionary`; pieces: `record-header`, `path`,
`record-detail`, `related-list`, `tabs`, `card`, `create-form`, `badge`; variants: `columns` (1, 2 or 3 columns),
`field-types`; patterns: `account-360`, `metrics`, `timeline`, `stage-guidance`, `missing-fields`, `wizard`, `kanban`,
`ai-summary`, `agent-panel`. Each entry's `variants` holds one or more specs (`icons` has none: it only lists `ICONS`).

`SldsMockup` draws the spec inside an iframe with the SLDS CSS, so SLDS doesn't restyle your app and your
app's CSS doesn't distort the mockup.

| `SldsMockup` prop | Default | What it does |
|---|---|---|
| `spec` | — | The json-render spec: an `App` root with `Screen` children, or any single component |
| `onAction` | — | Called with the label when someone clicks a mockup button (they do nothing else) |
| `annotations` | `false` | Shows the mockup annotations: a legend banner on record and list screens ("Mockup: this is how it would look…") and a grey "proposed" tag on every detail field without a `source` |
| `initialScreen` | first screen | Key of the `Screen` to show first |
| `highlighted` / `recent` | none | Key of a piece to outline / keys of pieces that just changed (they glow) |
| `hidden` | none | Keys of screen tabs to hide |
| `speaker` | `'client'` | With annotations: `'consultant'` makes the legend say "you said it" instead of "the client said it" |
| `height`, `title`, `scale`, `className`, `style` | `600`, `"Salesforce mockup"`, `1` | The iframe's size, accessible title, zoom and wrapper styling |

### 4. Give the catalog to a model

`catalog` is a regular json-render catalog. Import it from `json-render-slds/catalog` in server code (it doesn't touch
React or Vite assets; like the rest of the package it's TypeScript source, so run it through your bundler or a TS
runner):

```ts
import { catalog, validateSpec } from 'json-render-slds/catalog'

const system = catalog.prompt() // system prompt: components, props, and the JSONL patch output format

// before rendering a spec that came from a model:
const { ok, errors } = validateSpec(spec) // structure + every element's props against its zod schema
if (!ok) console.warn(errors)             // [{ key: 'header', type: 'RecordHeader', issues: ['actions: Invalid input: …'] }]
```

With `catalog.prompt()` the model answers with JSONL patches (RFC 6902) that json-render's `useUIStream` applies as they
arrive. `buildUserPrompt({ prompt, currentSpec })` from `@json-render/core` builds the user message, including edits to
an existing spec. Icon props only accept the names in `ICONS`.

`validateSpec` is also exported from the package root. `catalog.validate` alone only checks the structure (root,
elements, children), not the props. For compile-time checks, `SldsElement` is the union of all elements typed by the
catalog (discriminated by `type`) and `SldsProps<'RecordHeader'>` gives one component's props.

## Components

Main props only; the full zod schemas and the descriptions the model reads are in [`src/catalog.ts`](src/catalog.ts).
`icon` is one of `ICONS`; a field is `{ label, type, value?, options?, required?, helpText?, source? }` with `type` one
of `FIELD_TYPES`; a section is `{ title, fields }`; `tone` is `success`, `warning`, `error`, `info` or `neutral`.

| Component | SLDS blueprint | Main props | What it's for |
|---|---|---|---|
| `App` | Context Bar | `name`, `client?` | Root of the spec: the Lightning app bar, one tab per `Screen` child |
| `Screen` | Lightning page templates (Grid) | `title`, `type` (`record`, `list`, `create`, `home`), `object`, `icon`, `columns?`, `source?`; slots `header`, `sidebar`, `left` | One screen, with 1–3 columns |
| `Column` | — | — | Stacks its children (for example, the related lists in the Related tab) |
| `RecordHeader` | Page Header (record home) | `object`, `title`, `icon`, `highlights` (`{ label, value }[]`), `actions` | Object and record name, up to 5 highlighted fields and action buttons |
| `Path` | Path | `stages`, `current`, `pendingNote?` | The record's stages with the current one marked |
| `RecordDetail` | Record Detail (read-only form) | `sections`, `columns?` | Fields in sections, rendered by type (12 field types) |
| `RelatedList` | Card + Data Table | `title`, `icon`, `columns`, `rows`, `compact?`, `source?` | Related records as a table, or as tiles when `compact` (narrow column) |
| `ListView` | Object Home + Data Table | `object`, `icon`, `viewName`, `views?`, `columns` (`{ label, type }[]`), `rows` | List view with a view selector; status columns render as badges |
| `CreateForm` | Modal + Form | `object`, `title`, `sections`, `submitLabel` | The "New X" modal with editable fields; required ones get the red asterisk |
| `Card` | Card + Scoped Notification | `title`, `icon`, `text?`, `tone?`, `items?` (`{ text, detail?, knownBy? }[]`), `source?` | Free text or a list of items; with tone `warning` it lists open questions |
| `Tabs` | Tabs (default) | `tabs` | Child n shows in tab n |
| `Badge` | Badge | `label`, `tone` | A short status with a tone |
| `Metrics` | Card + Grid | `title?`, `metrics` (`{ label, value, detail?, tone? }[]`) | A strip of KPIs: label, big number and a line of context |
| `ActivityTimeline` | Activity Timeline | `title`, `events` (`{ type, title, date, detail? }[]`) | Tasks, calls, emails, events and notes, newest first |
| `Wizard` | Progress Indicator + Form | `title`, `steps`, `current`, `sections`, `submitLabel` | A multi-step Screen Flow: progress, the current step's fields, Previous / Next |
| `StageGuidance` | Path (coaching) | `stage`, `fields`, `guidance` | The current stage's key fields and guidance |
| `Kanban` | Object Home + Tile | `object`, `icon`, `groupBy`, `columns` (`{ title, total?, cards: { title, lines }[] }[]`) | One column per stage or status with record cards |
| `RecordSummary` | Card | `title`, `summary`, `keyPoints`, `basedOn` | AI-written record summary: a paragraph, key points and what it's based on |
| `AgentPanel` | Chat + Card | `title`, `messages` (`{ from: 'user' \| 'agent', text }[]`), `suggestions?` | A sample Agentforce chat about the record, with suggested questions |
| `MissingFields` | Progress Bar + Scoped Notification | `title`, `completed`, `total`, `missing` | Progress and the fields still missing to move stage or submit for approval |

`EXAMPLES` (in `src/examples.ts`) has a ready-made spec for every component and variant. The full screens use an `App`
or `Screen` root; the single-piece entries use a bare root (that element alone, no `App` around it), which `SldsMockup`
renders as is.

## What's inside

| File | What it is |
|---|---|
| `src/index.ts` | Public exports |
| `src/SldsMockup.tsx` | `SldsMockup` and `useSldsView`: render a spec with sane defaults |
| `src/catalog.ts` | The catalog (`defineCatalog` with zod): 20 components and their props, `ICONS`, `FIELD_TYPES`, `validateSpec` and the `SldsElement` / `SldsProps` types |
| `src/registry.tsx` | The React registry (`defineRegistry`) and the `View` context: each component with the blueprint's `slds-*` classes and the icons from the official sprites |
| `src/SldsCanvas.tsx` + `src/canvas.css` | The iframe canvas and the few styles it adds on top of SLDS |
| `src/keys.ts` | Spec helpers: `withKeys(spec)`, `screensOf(spec)` and `UNFRAMED_TYPES` |
| `src/streaming/patches.ts` | `diffPatches(before, after)` (diff to RFC 6902 patches in tree order) and `liveResponse()` (a `Response` for `useUIStream` that fills step by step) |
| `src/streaming/partial.ts` | `JsonCutter`: cuts a JSON that arrives in chunks at the last complete item of each top-level list and closes it, so you can use what already arrived |
| `src/examples.ts` | `EXAMPLES`: an example spec per component and variant (24 entries), with the blueprint it's based on and how it's built in Salesforce |
| `demo/` | The gallery: each example on the canvas, an "Annotations" toggle, and "Watch it build (streaming)" |

## Streaming

json-render's `useUIStream` posts to an endpoint and applies the JSONL patches it reads. If your model writes its own
JSON (not patches), `liveResponse` turns a sequence of specs into that stream on the server (or in a `fetch` handler),
and `JsonCutter` turns the model's half-written JSON into something you can parse:

```ts
import { JsonCutter, liveResponse, withKeys } from 'json-render-slds'

// POST /api/build — `modelChunks` is the model's text stream; `toSpec` is your code that maps its JSON to a spec
export async function handleBuild(modelChunks: AsyncIterable<string>, signal: AbortSignal): Promise<Response> {
  const live = liveResponse(null, signal)
  void (async () => {
    try {
      const cutter = new JsonCutter()
      for await (const chunk of modelChunks) {
        const json = cutter.push(chunk) // null until a new list item closes
        if (json) live.emit(withKeys(toSpec(JSON.parse(json))))
      }
      live.end()
    } catch (e) {
      await live.fail(e) // undoes the half-built spec, then shows the error
    }
  })()
  return live.response
}
```

```tsx
// client
const { spec, isStreaming, error, send } = useUIStream({ api: '/api/build' })
void send('build', { /* your context */ })
// …
{spec && <SldsMockup spec={spec} />}
```

`demo/api.ts` does the same in the browser, with a simulated model, by patching `window.fetch`.

### What made it fast

Measured in the prototype with Gemini 3.5 Flash-Lite: 70–80% of each update was waiting for the model's full
response. Rendering, diffing and assembling the spec add up to under 25 ms, even with 80 screens. What made the
difference:

1. **Ask for the JSON as a stream and use what's already closed.** With `JsonCutter`, every screen, field or related
   list that finishes arriving is assembled and shown; only the full response is saved. In the prototype, the first
   piece of the longest sentence went from 4.1 s to 1.4–1.6 s, with the full response taking 4 to 6 s.
2. **Pin the key order.** Without `propertyOrdering` in the `responseJsonSchema`, Gemini writes keys in alphabetical
   order, and what defines the structure (the screens) arrives last. Google's SDKs add it for you; if you call the REST
   API directly, add it yourself.
3. **No artificial waits between patches,** and all patches of a step in a single stream chunk: `useUIStream` renders
   once per chunk it reads.
4. **Fixed `loading` on `Renderer`.** `ElementRenderer` is `React.memo` and compares `loading`: flipping it at the
   start and at the end redraws the whole tree.
5. **Memoized context.** Your own context value changing identity goes through json-render's memo and redraws every
   piece (in the prototype, every 200 ms because of the clock and the mic level).
6. **Each piece's key in its props** (`withKeys`), instead of looking it up with `JSON.stringify` of the props on
   every render (slow, and it collided when two pieces were equal).
7. **Fail without losing the last state.** `controller.error()` drops whatever hasn't been read from the stream yet:
   to undo a half-built spec and then show the error, wait for the queue to drain (`liveResponse().fail`). And since
   `pull()` isn't called until `start()` finishes, long work can't live inside an async `start`.
8. **If the request is cancelled, close with an `AbortError`,** like a real `fetch`: `useUIStream` ignores it and
   doesn't apply anything else from a stale analysis.

## Advanced: wiring it by hand

`SldsMockup` is a thin wrapper. To place the pieces yourself (for example, your own `JSONUIProvider` with actions, or
the canvas inside your own layout), use `useSldsView`, which returns the keyed spec, a memoized `View` value and a store:

```tsx
import type { Spec } from '@json-render/core'
import { JSONUIProvider, Renderer } from '@json-render/react'
import { registry, SldsCanvas, useSldsView, View } from 'json-render-slds'

function MyMockup({ spec }: { spec: Spec }) {
  const { spec: keyed, view, store } = useSldsView(spec, { annotations: true })
  return (
    <SldsCanvas title="Mockup">
      <JSONUIProvider registry={registry} store={store}>
        <View.Provider value={view}>
          <Renderer spec={keyed} registry={registry} loading={false} />
        </View.Provider>
      </JSONUIProvider>
    </SldsCanvas>
  )
}
```

Or build the `ViewState` yourself (memoize it): `screen` and `select` (which screen is shown), `screens`
(`screensOf(spec)`, the app bar tabs), `recent` and `highlighted` (pieces to highlight), `hidden` (tabs to hide),
`onMockupAction`, and the optional `annotations` and `speaker`. Pass the spec through `withKeys` so pieces can be
highlighted (json-render doesn't pass the element key to the component, so it travels in `props.elementKey`).

## Credits

json-render is by [Chris Tate](https://github.com/ctate) at Vercel; [his post](https://x.com/ctatedev/status/2101022101750571357)
is where the idea for this came from.

## Licenses

- This repo: [MIT](LICENSE).
- SLDS (CSS and icons) is used as an npm dependency (`@salesforce-ux/design-system`) and is not copied into the repo; it
  has its own license (BSD-3 for the code, CC BY-ND 4.0 for icons and fonts).
- json-render is Apache-2.0.
