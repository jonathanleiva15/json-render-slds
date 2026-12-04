# json-render + SLDS

[English](README.md) · **Español**

Catálogo y registro de [json-render](https://github.com/vercel-labs/json-render) (0.23.2) hechos con el markup de los
blueprints de **SLDS** (Salesforce Lightning Design System 2.264), para maquetar pantallas de Salesforce en React sin
LWC: páginas de registro, listas, relacionadas, path, Kanban, formularios y más. Más las piezas para que el spec se arme
**en streaming** a medida que lo genera un modelo, lo más rápido posible.

json-render es de [Chris Tate](https://github.com/ctate), en Vercel; la idea de esto salió de [su post](https://x.com/ctatedev/status/2101022101750571357).

Salió del prototipo «Pantallas en vivo» (maquetas que se arman mientras se cuenta un proceso en una reunión). Acá queda
solo lo reutilizable: ni la app, ni el modelo, ni el audio. Todos los datos de los ejemplos son inventados.

```powershell
npm install
npm run dev     # demo en http://localhost:5341
npm test
```

## Qué hay

| Archivo | Qué es |
|---|---|
| `src/catalogo.ts` | El catálogo (`defineCatalog` con zod): 19 componentes y sus props |
| `src/registro.tsx` | El registro React (`defineRegistry`): cada componente con las clases `slds-*` del blueprint y los íconos de los sprites oficiales |
| `src/LienzoSlds.tsx` + `src/lienzo.css` | El lienzo: un iframe con el CSS de SLDS, para que no pise tu app y tu app no deforme la maqueta. Los componentes entran por un portal, así comparten estado y contexto |
| `src/marco.ts` | `conClaves(spec)`: pone la clave de cada pieza en `props.clave` para poder resaltarla (json-render no se la pasa al componente) |
| `src/streaming/parches.ts` | `parchesEntre(antes, despues)` (diff a parches RFC 6902 en orden de árbol) y `respuestaEnVivo()` (una `Response` para `useUIStream` que se llena paso a paso) |
| `src/streaming/parcial.ts` | `Cortador`: corta un JSON que llega en streaming en el último ítem completo de cada lista de primer nivel y lo cierra, para usar lo que ya llegó |
| `src/ejemplos.ts` | Un spec de ejemplo por componente y variante (24 entradas), con el blueprint en que se basa y cómo se construye en Salesforce |
| `src/demo/` | La galería: cada ejemplo en el lienzo, y «Ver cómo se arma en streaming» |

Componentes: `Aplicacion`, `Pantalla`, `Columna`, `EncabezadoRegistro`, `Path`, `DetalleRegistro`, `ListaRelacionada`,
`VistaLista`, `FormularioAlta`, `Tarjeta`, `Pestanas`, `Insignia`, `Indicadores`, `Cronologia`, `Asistente`,
`GuiaEtapa`, `Kanban`, `PanelAgente`, `Faltantes`.

## Uso

```tsx
import { createStateStore, JSONUIProvider, Renderer } from '@json-render/react'
import { registry, Vista } from './registro'
import { LienzoSlds } from './LienzoSlds'
import { conClaves } from './marco'

const store = createStateStore({})
const spec = conClaves(miSpec) // root: un elemento Aplicacion con hijos Pantalla

<LienzoSlds titulo="Maqueta">
  <JSONUIProvider registry={registry} store={store}>
    <Vista.Provider value={vista /* memoizado, ver abajo */}>
      <Renderer spec={spec} registry={registry} loading={false} />
    </Vista.Provider>
  </JSONUIProvider>
</LienzoSlds>
```

`Vista` lleva qué pantalla se ve, el índice de pantallas (`titulos`), qué piezas resaltar (`recientes`, `senalada`) y
qué hacer cuando tocan un botón de la maqueta. La demo (`src/demo/App.tsx`) es el ejemplo completo.

## Streaming: lo que aprendimos para que sea rápido

Medido en el prototipo con Gemini 3.5 Flash-Lite: el 70–80 % de cada actualización era esperar la respuesta entera del
modelo. Render, diff y armado del spec suman menos de 25 ms aun con 80 pantallas. Lo que hizo la diferencia:

1. **Pedir el JSON en streaming y usar lo que ya cerró.** Con `Cortador`, cada pantalla, campo o relacionada que termina
   de llegar se arma y se muestra; la respuesta entera es la única que se guarda. En el prototipo la primera pieza de
   la frase más larga pasó de 4,1 s a 1,4–1,6 s, con la respuesta entera tardando 4 a 6 s.
2. **Fijar el orden de las claves.** Sin `propertyOrdering` en el `responseJsonSchema`, Gemini escribe las claves en
   orden alfabético y lo que define la estructura (las pantallas) llega al final. Los SDK de Google lo agregan solos;
   si llamás a la API REST directo, agregalo vos.
3. **Sin esperas artificiales entre parches,** y todos los parches de un paso en un solo pedazo del stream:
   `useUIStream` hace un render por pedazo leído.
4. **`loading` fijo en `Renderer`.** `ElementRenderer` es `React.memo` y compara `loading`: su cambio al empezar y al
   terminar redibuja todo el árbol.
5. **Contexto memoizado.** Un contexto propio que cambia de identidad atraviesa el memo de json-render y redibuja todas
   las piezas (en el prototipo, cada 200 ms por el reloj y el nivel del micrófono).
6. **La clave de cada pieza en las props** (`conClaves`), no buscada por `JSON.stringify` de las props en cada render
   (lento, y chocaba si dos piezas eran iguales).
7. **Fallar sin perder lo último.** `controller.error()` descarta lo que todavía no se leyó del stream: para deshacer lo
   armado a medias y después mostrar el error, hay que esperar a que se vacíe la cola (`respuestaEnVivo().fallar`). Y
   como `pull()` no se llama hasta que `start()` termina, el trabajo largo no puede vivir dentro de un `start` async.
8. **Si el pedido se cancela, cortar con `AbortError`,** como un `fetch` de verdad: `useUIStream` lo ignora y no aplica
   nada más de un análisis viejo.

## Licencias

SLDS (CSS e íconos) se usa como dependencia de npm (`@salesforce-ux/design-system`), no se copia al repo; tiene su
propia licencia (BSD-3 para el código, CC BY-ND 4.0 para íconos y fuentes). json-render es Apache-2.0.
