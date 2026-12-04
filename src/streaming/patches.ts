// From the spec on screen to the new spec, as RFC 6902 patches (JSONL) for json-render's `useUIStream`: first the
// state and then the elements from top to bottom, so the tree builds in order.
import { diffToPatches, type JsonPatch, type Spec } from '@json-render/core'

/**
 * The patches that take `before` to `after`: `/root`, then `/state`, then each changed element in tree order
 * (breadth-first from the root), then removals. Pass `before = null` to build `after` from scratch.
 */
export function diffPatches(before: Spec | null, after: Spec): JsonPatch[] {
  const out: JsonPatch[] = []
  const a = before?.elements ?? {}
  if (before?.root !== after.root) out.push({ op: 'add', path: '/root', value: after.root })
  const sa = (before as any)?.state, sb = (after as any).state ?? {}
  if (!sa) out.push({ op: 'add', path: '/state', value: sb })
  else out.push(...diffToPatches(sa, sb, '/state'))
  const order: string[] = []
  const queue = [after.root]
  while (queue.length) {
    const k = queue.shift()!
    if (!k || order.includes(k) || !after.elements[k]) continue
    order.push(k)
    const el = after.elements[k]
    queue.push(...(el.children ?? []), ...(Object.values((el as any).slots ?? {}).flat() as string[]))
  }
  for (const k of order) if (JSON.stringify(a[k]) !== JSON.stringify(after.elements[k])) out.push({ op: 'add', path: `/elements/${k}`, value: after.elements[k] })
  for (const k of Object.keys(a)) if (!after.elements[k]) out.push({ op: 'remove', path: `/elements/${k}` })
  return out
}

/** What {@link liveResponse} returns. */
export interface LiveResponse {
  /** The `Response` to hand to `useUIStream` (return it from your `fetch` handler). */
  response: Response
  /** Sends, in a single chunk, the patches from the last emitted spec to `spec`. Returns how many patches it sent. */
  emit: (spec: Spec) => number
  /** Closes the stream. */
  end: () => void
  /** Undoes the half-built spec and, once that has been read, errors the stream so `useUIStream` shows the error. */
  fail: (e: unknown) => Promise<void>
}

/**
 * A response for `useUIStream` that fills up as you go: each `emit(spec)` sends, in a single chunk, the patches since
 * the last emitted spec (one render per step, no waits). `end()` closes it; `fail(e)` undoes the half-built spec and
 * makes `useUIStream` show the error. If the request is aborted, reading ends with an AbortError, like a fetch.
 *
 * @param current The spec the client is already showing (null if none): patches are computed from it.
 * @param signal The request's abort signal, if any.
 */
export function liveResponse(current: Spec | null, signal?: AbortSignal | null): LiveResponse {
  const enc = new TextEncoder()
  let c!: ReadableStreamDefaultController<Uint8Array>
  let open = true, emitted = current
  // `controller.error()` drops whatever hasn't been read yet: before failing, wait for the queue to drain
  let onDrain: (() => void) | null = null
  const drained = () => new Promise<void>((ok) => { if (!open || (c.desiredSize ?? 1) > 0) ok(); else onDrain = ok })
  const body = new ReadableStream<Uint8Array>({
    start(x) { c = x },
    pull() { onDrain?.(); onDrain = null },
    cancel() { open = false; onDrain?.(); onDrain = null },
  })
  const close = (e?: unknown) => { if (!open) return; open = false; try { if (e) c.error(e); else c.close() } catch { /* already closed */ } }
  const aborted = () => close(new DOMException('Aborted', 'AbortError'))
  if (signal?.aborted) aborted()
  signal?.addEventListener('abort', aborted)
  const emit = (spec: Spec) => {
    if (!open) return 0
    const ps = diffPatches(emitted, spec)
    emitted = spec
    if (ps.length) c.enqueue(enc.encode(ps.map((p) => JSON.stringify(p) + '\n').join('')))
    return ps.length
  }
  return {
    response: new Response(body, { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } }),
    emit,
    end: () => close(),
    fail: async (e: unknown) => {
      if (emitted !== current) emit(current ?? ({ root: '', elements: {} } as unknown as Spec))
      await drained()
      close(e instanceof Error ? e : new Error(String(e)))
    },
  }
}
