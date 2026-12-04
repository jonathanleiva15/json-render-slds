// La «API» de la demo, en el mismo navegador: atiende `/api/armar` (lo que pide `useUIStream`) y simula un generador que
// entrega el spec de a pedazos, como llegaría de un LLM en streaming. Cada pedazo sale apenas está, sin esperas de la UI;
// la pausa entre pedazos es la del «modelo» simulado.
import type { Spec } from '@json-render/core'
import { BIBLIOTECA } from '../ejemplos'
import { conClaves } from '../marco'
import { respuestaEnVivo } from '../streaming/parches'

const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** Specs intermedios: el árbol se va completando de arriba hacia abajo, un elemento por paso. */
export function pasos(spec: Spec): Spec[] {
  const orden: string[] = []
  const cola = [spec.root]
  while (cola.length) {
    const k = cola.shift()!
    if (!k || orden.includes(k) || !spec.elements[k]) continue
    orden.push(k)
    const e = spec.elements[k] as any
    cola.push(...(e.children ?? []), ...(Object.values(e.slots ?? {}).flat() as string[]))
  }
  return orden.map((_, i) => {
    const ya = new Set(orden.slice(0, i + 1))
    const elements = Object.fromEntries(orden.slice(0, i + 1).map((k) => {
      const e = spec.elements[k] as any
      const hijos = (e.children ?? []).filter((h: string) => ya.has(h))
      const slots = e.slots ? Object.fromEntries(Object.entries(e.slots).map(([n, hs]) => [n, (hs as string[]).filter((h) => ya.has(h))])) : undefined
      return [k, { ...e, children: hijos, ...(slots ? { slots } : {}) }]
    }))
    return { ...spec, elements } as Spec
  })
}

export function instalarApiDemo() {
  const original = window.fetch.bind(window)
  window.fetch = async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url, location.href)
    if (url.origin !== location.origin || url.pathname !== '/api/armar') return original(entrada as any, init)
    const cuerpo = JSON.parse(String(init?.body ?? '{}'))
    const { id, variante, ms = 120 } = cuerpo.context ?? {}
    const spec = BIBLIOTECA.find((e) => e.id === id)?.variantes[variante ?? 0]?.spec
    const vivo = respuestaEnVivo(null, init?.signal)
    void (async () => {
      if (!spec) return vivo.fallar(new Error(`No hay ejemplo «${id}»`))
      for (const s of pasos(spec)) { vivo.emitir(conClaves(s)); await esperar(ms) }
      vivo.fin()
    })()
    return vivo.response
  }
}
