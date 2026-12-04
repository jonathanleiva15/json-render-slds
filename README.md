# json-render + SLDS

**English** · [Español](README.es.md)

A [json-render](https://github.com/vercel-labs/json-render) (0.23.2) catalog and registry built from the markup of the
**SLDS** blueprints (Salesforce Lightning Design System 2.264), to mock up Salesforce screens in React without LWC:
record pages, list views, related lists, path, Kanban, forms and more. It also includes the pieces that let the spec
build **while streaming** as a model generates it, as fast as possible.

json-render is by [Chris Tate](https://github.com/ctate) at Vercel; [his post about it](https://x.com/ctatedev/status/2101022101750571357) is where the idea for this came from.

It comes from the «Pantallas en vivo» prototype (mockups that build while someone explains a process in a meeting).
Only the reusable parts are here: no app, no model, no audio. All example data is made up.

The component names and the example content are in Spanish, because the prototype was built for Spanish-speaking
teams.

```powershell
npm install
npm run dev     # demo at http://localhost:5341
npm test
```

## What's inside

| File | What it is |
|---|---|
| `src/catalogo.ts` | The catalog (`defineCatalog` with zod): 19 components and their props |
| `src/registro.tsx` | The React registry (`defineRegistry`): each component with the blueprint's `slds-*` classes and the icons from the official sprites |
| `src/LienzoSlds.tsx` + `src/lienzo.css` | The canvas: an iframe with the SLDS CSS, so it doesn't clash with your app and your app doesn't distort the mockup. Components go in through a portal, so they share state and context |
| `src/marco.ts` | `conClaves(spec)`: puts each element's key in `props.clave` so it can be highlighted (json-render doesn't pass the key to the component) |
| `src/streaming/parches.ts` | `parchesEntre(before, after)` (diff to RFC 6902 patches in tree order) and `respuestaEnVivo()` (a `Response` for `useUIStream` that fills step by step) |
| `src/streaming/parcial.ts` | `Cortador`: cuts a JSON that arrives in chunks at the last complete item of each top-level list and closes it, so you can use what already arrived |
| `src/ejemplos.ts` | An example spec per component and variant (24 entries), with the blueprint it's based on and how it's built in Salesforce |
| `src/demo/` | The gallery: each example on the canvas, plus «Ver cómo se arma en streaming» (watch it build while streaming) |

Components: `Aplicacion` (app), `Pantalla` (screen), `Columna` (column), `EncabezadoRegistro` (record header), `Path`,
`DetalleRegistro` (record detail), `ListaRelacionada` (related list), `VistaLista` (list view), `FormularioAlta`
(create form), `Tarjeta` (card), `Pestanas` (tabs), `Insignia` (badge), `Indicadores` (KPIs), `Cronologia` (activity
timeline), `Asistente` (step wizard), `GuiaEtapa` (stage guidance), `Kanban`, `PanelAgente` (agent panel), `Faltantes`
(missing fields).

## Usage

```tsx
import { createStateStore, JSONUIProvider, Renderer } from '@json-render/react'
import { registry, Vista } from './registro'
import { LienzoSlds } from './LienzoSlds'
import { conClaves } from './marco'

const store = createStateStore({})
const spec = conClaves(mySpec) // root: an Aplicacion element with Pantalla children

<LienzoSlds titulo="Mockup">
  <JSONUIProvider registry={registry} store={store}>
    <Vista.Provider value={vista /* memoized, see below */}>
      <Renderer spec={spec} registry={registry} loading={false} />
    </Vista.Provider>
  </JSONUIProvider>
</LienzoSlds>
```

`Vista` holds which screen is shown, the screen index (`titulos`), which pieces to highlight (`recientes`, `senalada`)
and what to do when someone clicks a button in the mockup. The demo (`src/demo/App.tsx`) is the full example.

## Streaming: what we learned to make it fast

Measured in the prototype with Gemini 3.5 Flash-Lite: 70–80% of each update was waiting for the model's full
response. Rendering, diffing and assembling the spec add up to under 25 ms, even with 80 screens. What made the
difference:

1. **Ask for the JSON as a stream and use what's already closed.** With `Cortador`, every screen, field or related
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
6. **Each piece's key in its props** (`conClaves`), instead of looking it up with `JSON.stringify` of the props on
   every render (slow, and it collided when two pieces were equal).
7. **Fail without losing the last state.** `controller.error()` drops whatever hasn't been read from the stream yet:
   to undo a half-built spec and then show the error, wait for the queue to drain (`respuestaEnVivo().fallar`). And
   since `pull()` isn't called until `start()` finishes, long work can't live inside an async `start`.
8. **If the request is cancelled, close with an `AbortError`,** like a real `fetch`: `useUIStream` ignores it and
   doesn't apply anything else from a stale analysis.

## Licenses

SLDS (CSS and icons) is used as an npm dependency (`@salesforce-ux/design-system`) and is not copied into the repo; it
has its own license (BSD-3 for the code, CC BY-ND 4.0 for icons and fonts). json-render is Apache-2.0.
