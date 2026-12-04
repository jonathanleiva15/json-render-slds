// Del spec que se ve al spec nuevo, en parches RFC 6902 (JSONL) para `useUIStream` de json-render: primero el state y
// después los elementos de arriba hacia abajo, para que el árbol se arme en orden.
import { diffToPatches, type Spec } from '@json-render/core'

export function parchesEntre(antes: Spec | null, despues: Spec) {
  const out: any[] = []
  const a = antes?.elements ?? {}
  if (antes?.root !== despues.root) out.push({ op: 'add', path: '/root', value: despues.root })
  const ea = (antes as any)?.state, eb = (despues as any).state ?? {}
  if (!ea) out.push({ op: 'add', path: '/state', value: eb })
  else out.push(...diffToPatches(ea, eb, '/state'))
  const orden: string[] = []
  const cola = [despues.root]
  while (cola.length) {
    const k = cola.shift()!
    if (!k || orden.includes(k) || !despues.elements[k]) continue
    orden.push(k)
    const el = despues.elements[k]
    cola.push(...(el.children ?? []), ...(Object.values((el as any).slots ?? {}).flat() as string[]))
  }
  for (const k of orden) if (JSON.stringify(a[k]) !== JSON.stringify(despues.elements[k])) out.push({ op: 'add', path: `/elements/${k}`, value: despues.elements[k] })
  for (const k of Object.keys(a)) if (!despues.elements[k]) out.push({ op: 'remove', path: `/elements/${k}` })
  return out
}

/**
 * Una respuesta para `useUIStream` que se va llenando: cada `emitir(spec)` manda, en un solo pedazo, los parches desde
 * lo último emitido (un render por paso, sin esperas). `fin()` cierra; `fallar(e)` deshace lo armado a medias y
 * hace que `useUIStream` muestre el error. Si el pedido se cancela, la lectura termina con AbortError, como un fetch.
 */
export function respuestaEnVivo(actual: Spec | null, signal?: AbortSignal | null) {
  const enc = new TextEncoder()
  let c!: ReadableStreamDefaultController<Uint8Array>
  let abierto = true, emitido = actual
  // `controller.error()` descarta lo que todavía no se leyó: antes de fallar hay que esperar a que se vacíe la cola
  let alVaciarse: (() => void) | null = null
  const vaciada = () => new Promise<void>((ok) => { if (!abierto || (c.desiredSize ?? 1) > 0) ok(); else alVaciarse = ok })
  const body = new ReadableStream<Uint8Array>({
    start(x) { c = x },
    pull() { alVaciarse?.(); alVaciarse = null },
    cancel() { abierto = false; alVaciarse?.(); alVaciarse = null },
  })
  const cerrar = (e?: unknown) => { if (!abierto) return; abierto = false; try { if (e) c.error(e); else c.close() } catch { /* ya cerrado */ } }
  const cancelado = () => cerrar(new DOMException('Se canceló', 'AbortError'))
  if (signal?.aborted) cancelado()
  signal?.addEventListener('abort', cancelado)
  const emitir = (spec: Spec) => {
    if (!abierto) return 0
    const ps = parchesEntre(emitido, spec)
    emitido = spec
    if (ps.length) c.enqueue(enc.encode(ps.map((p) => JSON.stringify(p) + '\n').join('')))
    return ps.length
  }
  return {
    response: new Response(body, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } }),
    emitir,
    fin: () => cerrar(),
    /** Deshace lo armado a medias y, cuando eso ya se leyó, corta con el error. */
    fallar: async (e: unknown) => {
      if (emitido !== actual) emitir(actual ?? ({ root: '', elements: {} } as unknown as Spec))
      await vaciada()
      cerrar(e instanceof Error ? e : new Error(String(e)))
    },
  }
}
