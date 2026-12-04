# json-render + SLDS

[English](README.md) · **Español**

Maquetar pantallas de Salesforce en React, sin LWC ni org: un catálogo y un registro de
[json-render](https://github.com/vercel-labs/json-render) (0.23.2) hechos con el markup de los blueprints de **SLDS**
(Salesforce Lightning Design System 2.264). Un modelo (o tu propio código) escribe un spec JSON — páginas de registro,
listas, relacionadas, path, Kanban, formularios y más — y se dibuja como SLDS de verdad. Incluye también las piezas para
que el spec se arme **mientras un LLM lo genera en streaming**, lo más rápido posible. Salió de un prototipo que armaba
maquetas en vivo mientras alguien contaba un proceso en una reunión; acá queda solo lo reutilizable (ni la app, ni el
modelo, ni el audio) y todos los datos de los ejemplos son inventados.

## Para arrancar

```bash
git clone https://github.com/jonathanleiva15/json-render-slds.git
cd json-render-slds
npm install
npm run dev     # galería de ejemplos en http://localhost:5341
npm test        # tests unitarios (vitest)
```

También están `npm run typecheck` y `npm run build`.

## Usarlo en tu app

### 1. Instalalo con sus peer dependencies

```bash
npm i github:jonathanleiva15/json-render-slds react react-dom @json-render/core @json-render/react zod
```

React, json-render y zod son peer dependencies, así tu app y este paquete comparten una sola copia (un segundo React o
un segundo contexto de json-render rompen el render). `@salesforce-ux/design-system` viene con el paquete. También podés
copiar la carpeta `src/` a tu proyecto.

### 2. Configurá Vite (obligatorio)

El paquete trae el código TypeScript (`exports` apunta a `src/index.ts`), así que está pensado para un bundler como
Vite. Agregá esto a tu `vite.config.ts`:

```ts
export default defineConfig({
  plugins: [react()],
  // obligatorio: el CSS de SLDS usa `:nth-child(1 of .class)`, que lightningcss no sabe minificar, y `vite build` falla
  build: { cssMinify: false },
})
```

Tu `tsconfig` necesita `"types": ["vite/client"]` (las plantillas de Vite ya lo traen), porque el lienzo importa el CSS y
los sprites de íconos de SLDS con `?url` / `?inline`.

**Peso.** La hoja de estilos de SLDS (unos 984 kB, 119 kB con gzip) y los dos sprites de íconos (standard y utility, unos
460 kB cada uno) salen como assets aparte y se cargan dentro del iframe cuando se monta una maqueta; tu bundle de JS solo
lleva sus URL.

### 3. Dibujá una pantalla

```tsx
import { SldsMockup, type SldsElement } from 'json-render-slds'

// Una página de registro: encabezado y path arriba (slot `header`), el detalle en pestañas y las relacionadas a la derecha (slot `sidebar`)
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

Tipar `elements` como `Record<string, SldsElement>` hace que TypeScript revise las props de cada componente. Cada
elemento necesita un array `children` (vacío en las hojas); las props opcionales (`source`, `client`, `columns`,
`tone`…) se pueden omitir. En una pantalla `record`, `RecordHeader` y `Path` van en el slot `header`, la columna
principal lleva `Tabs` (el hijo n se muestra en la pestaña n) y las tarjetas y relacionadas van en `sidebar` (o `left`,
con `columns: 3`).

**Partir de un ejemplo.** `EXAMPLES` trae un spec listo por componente y variante:

```tsx
import { EXAMPLES, SldsMockup } from 'json-render-slds'

const recordPage = EXAMPLES.find((e) => e.id === 'record-page')!.variants[0].spec

export function Example() {
  return <SldsMockup spec={recordPage} annotations />
}
```

Los `id` disponibles — pantallas: `record-page`, `list-view`, `app`, `data-dictionary`; piezas: `record-header`, `path`,
`record-detail`, `related-list`, `tabs`, `card`, `create-form`, `badge`; variantes: `columns` (1, 2 o 3 columnas),
`field-types`; patrones: `account-360`, `metrics`, `timeline`, `stage-guidance`, `missing-fields`, `wizard`, `kanban`,
`ai-summary`, `agent-panel`. Las `variants` de cada entrada traen uno o más specs (`icons` no tiene: solo lista `ICONS`).

`SldsMockup` dibuja el spec dentro de un iframe con el CSS de SLDS, para que SLDS no pise tu
app y el CSS de tu app no deforme la maqueta.

| Prop de `SldsMockup` | Por defecto | Qué hace |
|---|---|---|
| `spec` | — | El spec de json-render: una raíz `App` con hijos `Screen`, o cualquier componente suelto |
| `onAction` | — | Se llama con la etiqueta cuando tocan un botón de la maqueta (no hacen nada más) |
| `annotations` | `false` | Muestra las anotaciones de maqueta: una leyenda en las pantallas de registro y de lista («Mockup: this is how it would look…») y una etiqueta gris «proposed» en cada campo del detalle sin `source` |
| `initialScreen` | la primera | Clave de la `Screen` que se muestra primero |
| `highlighted` / `recent` | ninguna | Clave de una pieza a marcar / claves de piezas que acaban de cambiar (brillan) |
| `hidden` | ninguna | Claves de pestañas de pantalla a ocultar |
| `speaker` | `'client'` | Con anotaciones: `'consultant'` hace que la leyenda diga «you said it» en vez de «the client said it» |
| `height`, `title`, `scale`, `className`, `style` | `600`, `"Salesforce mockup"`, `1` | Alto del iframe, título accesible, zoom y estilos del contenedor |

### 4. Darle el catálogo a un modelo

`catalog` es un catálogo normal de json-render. Importalo desde `json-render-slds/catalog` en código de servidor (no toca
React ni los assets de Vite; como el resto del paquete es código TypeScript, así que pasalo por tu bundler o un runner
de TS):

```ts
import { catalog, validateSpec } from 'json-render-slds/catalog'

const system = catalog.prompt() // prompt de sistema: componentes, props y el formato de salida en parches JSONL

// antes de dibujar un spec que vino de un modelo:
const { ok, errors } = validateSpec(spec) // estructura + las props de cada elemento contra su esquema zod
if (!ok) console.warn(errors)             // [{ key: 'header', type: 'RecordHeader', issues: ['actions: Invalid input: …'] }]
```

Con `catalog.prompt()` el modelo responde con parches JSONL (RFC 6902) que `useUIStream` de json-render aplica a medida
que llegan. `buildUserPrompt({ prompt, currentSpec })` de `@json-render/core` arma el mensaje del usuario, también para
editar un spec existente. Las props `icon` solo aceptan los nombres de `ICONS`.

`validateSpec` también se exporta desde la raíz del paquete. `catalog.validate` solo revisa la estructura (root,
elements, children), no las props. Para chequeos en tiempo de compilación, `SldsElement` es la unión de todos los
elementos tipados por el catálogo (discriminada por `type`) y `SldsProps<'RecordHeader'>` da las props de un componente.

## Componentes

Solo las props principales; los esquemas zod completos y las descripciones que lee el modelo están en
[`src/catalog.ts`](src/catalog.ts). `icon` es uno de `ICONS`; un campo es
`{ label, type, value?, options?, required?, helpText?, source? }` con `type` uno de `FIELD_TYPES`; una sección es
`{ title, fields }`; `tone` es `success`, `warning`, `error`, `info` o `neutral`.

| Componente | Blueprint de SLDS | Props principales | Para qué sirve |
|---|---|---|---|
| `App` | Context Bar | `name`, `client?` | Raíz del spec: la barra de la app Lightning, una pestaña por hijo `Screen` |
| `Screen` | Plantillas de Lightning page (Grid) | `title`, `type` (`record`, `list`, `create`, `home`), `object`, `icon`, `columns?`, `source?`; slots `header`, `sidebar`, `left` | Una pantalla, de 1 a 3 columnas |
| `Column` | — | — | Apila sus hijos (por ejemplo, las relacionadas de la pestaña Related) |
| `RecordHeader` | Page Header (record home) | `object`, `title`, `icon`, `highlights` (`{ label, value }[]`), `actions` | Objeto y nombre del registro, hasta 5 campos destacados y los botones de acción |
| `Path` | Path | `stages`, `current`, `pendingNote?` | Las etapas del registro con la actual marcada |
| `RecordDetail` | Record Detail (formulario de lectura) | `sections`, `columns?` | Campos en secciones, dibujados según su tipo (12 tipos de campo) |
| `RelatedList` | Card + Data Table | `title`, `icon`, `columns`, `rows`, `compact?`, `source?` | Registros relacionados en tabla, o en tiles con `compact` (columna angosta) |
| `ListView` | Object Home + Data Table | `object`, `icon`, `viewName`, `views?`, `columns` (`{ label, type }[]`), `rows` | List view con selector de vistas; las columnas de estado se ven como badges |
| `CreateForm` | Modal + Form | `object`, `title`, `sections`, `submitLabel` | El modal «New X» con campos editables; los obligatorios llevan el asterisco rojo |
| `Card` | Card + Scoped Notification | `title`, `icon`, `text?`, `tone?`, `items?` (`{ text, detail?, knownBy? }[]`), `source?` | Texto libre o una lista de ítems; con tono `warning` lista lo que falta confirmar |
| `Tabs` | Tabs (default) | `tabs` | El hijo n se muestra en la pestaña n |
| `Badge` | Badge | `label`, `tone` | Un estado corto con su tono |
| `Metrics` | Card + Grid | `title?`, `metrics` (`{ label, value, detail?, tone? }[]`) | Una franja de KPI: etiqueta, número grande y una línea de contexto |
| `ActivityTimeline` | Activity Timeline | `title`, `events` (`{ type, title, date, detail? }[]`) | Tareas, llamadas, correos, eventos y notas, del más nuevo al más viejo |
| `Wizard` | Progress Indicator + Form | `title`, `steps`, `current`, `sections`, `submitLabel` | Un Screen Flow por pasos: avance, los campos del paso actual, Previous / Next |
| `StageGuidance` | Path (coaching) | `stage`, `fields`, `guidance` | Los campos clave de la etapa actual y los consejos |
| `Kanban` | Object Home + Tile | `object`, `icon`, `groupBy`, `columns` (`{ title, total?, cards: { title, lines }[] }[]`) | Una columna por etapa o estado con las tarjetas de los registros |
| `RecordSummary` | Card | `title`, `summary`, `keyPoints`, `basedOn` | Resumen del registro escrito por IA: un párrafo, los puntos clave y de dónde sale |
| `AgentPanel` | Chat + Card | `title`, `messages` (`{ from: 'user' \| 'agent', text }[]`), `suggestions?` | Una charla de ejemplo con Agentforce sobre el registro, con preguntas sugeridas |
| `MissingFields` | Progress Bar + Scoped Notification | `title`, `completed`, `total`, `missing` | El avance y los campos que faltan para pasar de etapa o enviar a aprobación |

`EXAMPLES` (en `src/examples.ts`) trae un spec listo por componente y variante. Las pantallas completas usan una raíz
`App` o `Screen`; las entradas de una sola pieza usan una raíz suelta (ese elemento solo, sin `App` alrededor), que
`SldsMockup` dibuja tal cual.

## Qué hay

| Archivo | Qué es |
|---|---|
| `src/index.ts` | Las exportaciones públicas |
| `src/SldsMockup.tsx` | `SldsMockup` y `useSldsView`: dibujar un spec con valores por defecto razonables |
| `src/catalog.ts` | El catálogo (`defineCatalog` con zod): 20 componentes y sus props, `ICONS`, `FIELD_TYPES`, `validateSpec` y los tipos `SldsElement` / `SldsProps` |
| `src/registry.tsx` | El registro React (`defineRegistry`) y el contexto `View`: cada componente con las clases `slds-*` del blueprint y los íconos de los sprites oficiales |
| `src/SldsCanvas.tsx` + `src/canvas.css` | El lienzo (iframe) y los pocos estilos que agrega sobre SLDS |
| `src/keys.ts` | Helpers del spec: `withKeys(spec)`, `screensOf(spec)` y `UNFRAMED_TYPES` |
| `src/streaming/patches.ts` | `diffPatches(before, after)` (diff a parches RFC 6902 en orden de árbol) y `liveResponse()` (una `Response` para `useUIStream` que se llena paso a paso) |
| `src/streaming/partial.ts` | `JsonCutter`: corta un JSON que llega en pedazos en el último ítem completo de cada lista de primer nivel y lo cierra, para usar lo que ya llegó |
| `src/examples.ts` | `EXAMPLES`: un spec de ejemplo por componente y variante (24 entradas), con el blueprint en que se basa y cómo se construye en Salesforce |
| `demo/` | La galería: cada ejemplo en el lienzo, un interruptor «Annotations» y «Watch it build (streaming)» |

## Streaming

`useUIStream` de json-render hace un POST a un endpoint y aplica los parches JSONL que va leyendo. Si tu modelo escribe
su propio JSON (no parches), `liveResponse` convierte una secuencia de specs en ese stream en el servidor (o en un
handler de `fetch`), y `JsonCutter` convierte el JSON a medio escribir del modelo en algo que se puede parsear:

```ts
import { JsonCutter, liveResponse, withKeys } from 'json-render-slds'

// POST /api/build — `modelChunks` es el stream de texto del modelo; `toSpec` es tu código que pasa su JSON a un spec
export async function handleBuild(modelChunks: AsyncIterable<string>, signal: AbortSignal): Promise<Response> {
  const live = liveResponse(null, signal)
  void (async () => {
    try {
      const cutter = new JsonCutter()
      for await (const chunk of modelChunks) {
        const json = cutter.push(chunk) // null hasta que cierra un ítem nuevo de una lista
        if (json) live.emit(withKeys(toSpec(JSON.parse(json))))
      }
      live.end()
    } catch (e) {
      await live.fail(e) // deshace lo armado a medias y después muestra el error
    }
  })()
  return live.response
}
```

```tsx
// cliente
const { spec, isStreaming, error, send } = useUIStream({ api: '/api/build' })
void send('build', { /* tu contexto */ })
// …
{spec && <SldsMockup spec={spec} />}
```

`demo/api.ts` hace lo mismo en el navegador, con un modelo simulado, interceptando `window.fetch`.

### Lo que lo hizo rápido

Medido en el prototipo con Gemini 3.5 Flash-Lite: el 70–80 % de cada actualización era esperar la respuesta entera del
modelo. Render, diff y armado del spec suman menos de 25 ms aun con 80 pantallas. Lo que hizo la diferencia:

1. **Pedir el JSON en streaming y usar lo que ya cerró.** Con `JsonCutter`, cada pantalla, campo o relacionada que
   termina de llegar se arma y se muestra; la respuesta entera es la única que se guarda. En el prototipo la primera
   pieza de la frase más larga pasó de 4,1 s a 1,4–1,6 s, con la respuesta entera tardando 4 a 6 s.
2. **Fijar el orden de las claves.** Sin `propertyOrdering` en el `responseJsonSchema`, Gemini escribe las claves en
   orden alfabético y lo que define la estructura (las pantallas) llega al final. Los SDK de Google lo agregan solos;
   si llamás a la API REST directo, agregalo vos.
3. **Sin esperas artificiales entre parches,** y todos los parches de un paso en un solo pedazo del stream:
   `useUIStream` hace un render por pedazo leído.
4. **`loading` fijo en `Renderer`.** `ElementRenderer` es `React.memo` y compara `loading`: su cambio al empezar y al
   terminar redibuja todo el árbol.
5. **Contexto memoizado.** Un contexto propio que cambia de identidad atraviesa el memo de json-render y redibuja todas
   las piezas (en el prototipo, cada 200 ms por el reloj y el nivel del micrófono).
6. **La clave de cada pieza en las props** (`withKeys`), no buscada por `JSON.stringify` de las props en cada render
   (lento, y chocaba si dos piezas eran iguales).
7. **Fallar sin perder lo último.** `controller.error()` descarta lo que todavía no se leyó del stream: para deshacer lo
   armado a medias y después mostrar el error, hay que esperar a que se vacíe la cola (`liveResponse().fail`). Y como
   `pull()` no se llama hasta que `start()` termina, el trabajo largo no puede vivir dentro de un `start` async.
8. **Si el pedido se cancela, cortar con `AbortError`,** como un `fetch` de verdad: `useUIStream` lo ignora y no aplica
   nada más de un análisis viejo.

## Avanzado: armarlo a mano

`SldsMockup` es un envoltorio fino. Para ubicar las piezas vos (por ejemplo, tu propio `JSONUIProvider` con acciones, o
el lienzo dentro de tu layout), usá `useSldsView`, que devuelve el spec con claves, un valor de `View` memoizado y un
store:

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

O armá el `ViewState` vos (memoizado): `screen` y `select` (qué pantalla se ve), `screens` (`screensOf(spec)`, las
pestañas de la app), `recent` y `highlighted` (piezas a resaltar), `hidden` (pestañas a ocultar), `onMockupAction`, y
los opcionales `annotations` y `speaker`. Pasá el spec por `withKeys` para poder resaltar piezas (json-render no le pasa
la clave del elemento al componente, así que viaja en `props.elementKey`).

## Créditos

json-render es de [Chris Tate](https://github.com/ctate), en Vercel; la idea de esto salió de
[su post](https://x.com/ctatedev/status/2101022101750571357).

## Licencias

- Este repo: [MIT](LICENSE).
- SLDS (CSS e íconos) se usa como dependencia de npm (`@salesforce-ux/design-system`), no se copia al repo; tiene su
  propia licencia (BSD-3 para el código, CC BY-ND 4.0 para íconos y fuentes).
- json-render es Apache-2.0.
