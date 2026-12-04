// The demo's "API", inside the same browser: it answers `/api/build` (what `useUIStream` requests) and simulates a
// generator that delivers the spec in pieces, the way it would arrive from an LLM while streaming. Each piece goes out
// as soon as it's ready, with no UI waits; the pause between pieces is the simulated "model".
import type { Spec } from '@json-render/core'
import { EXAMPLES, liveResponse, withKeys } from '../src'

const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** Intermediate specs: the tree fills in from top to bottom, one element per step. */
export function steps(spec: Spec): Spec[] {
  const order: string[] = []
  const queue = [spec.root]
  while (queue.length) {
    const k = queue.shift()!
    if (!k || order.includes(k) || !spec.elements[k]) continue
    order.push(k)
    const e = spec.elements[k] as any
    queue.push(...(e.children ?? []), ...(Object.values(e.slots ?? {}).flat() as string[]))
  }
  return order.map((_, i) => {
    const seen = new Set(order.slice(0, i + 1))
    const elements = Object.fromEntries(order.slice(0, i + 1).map((k) => {
      const e = spec.elements[k] as any
      const children = (e.children ?? []).filter((h: string) => seen.has(h))
      const slots = e.slots ? Object.fromEntries(Object.entries(e.slots).map(([n, hs]) => [n, (hs as string[]).filter((h) => seen.has(h))])) : undefined
      return [k, { ...e, children, ...(slots ? { slots } : {}) }]
    }))
    return { ...spec, elements } as Spec
  })
}

/** Patches `window.fetch` so `POST /api/build` streams an example spec step by step. */
export function installDemoApi() {
  const original = window.fetch.bind(window)
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href)
    if (url.origin !== location.origin || url.pathname !== '/api/build') return original(input as any, init)
    const body = JSON.parse(String(init?.body ?? '{}'))
    const { id, variant, ms = 120 } = body.context ?? {}
    const spec = EXAMPLES.find((e) => e.id === id)?.variants[variant ?? 0]?.spec
    const live = liveResponse(null, init?.signal)
    void (async () => {
      if (!spec) return live.fail(new Error(`No example "${id}"`))
      for (const s of steps(spec)) { live.emit(withKeys(s)); await wait(ms) }
      live.end()
    })()
    return live.response
  }
}
