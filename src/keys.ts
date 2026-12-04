// Spec helpers. The catalog describes the components and their props; the spec can be built by your own code or by a
// model. Each piece on the canvas is wrapped in a frame that knows its key in the spec (to highlight the piece that
// was just built, or the one someone pointed at). json-render doesn't pass the key to the component, so it travels in
// `props.elementKey`.
import type { Spec } from '@json-render/core'

/** Types that are the frame (the app, each screen and their columns), not pieces: they are never highlighted. */
export const UNFRAMED_TYPES = new Set(['App', 'Screen', 'Column'])

/** Returns a copy of the spec with `props.elementKey` on every piece. Call it when you build the spec, before sending it. */
export function withKeys(spec: Spec): Spec {
  const elements = Object.fromEntries(Object.entries(spec.elements).map(([k, e]) =>
    [k, UNFRAMED_TYPES.has(e.type) ? e : { ...e, props: { ...e.props, elementKey: k } }]))
  return { ...spec, elements } as Spec
}

/** One tab of the app's navigation bar: a Screen child of the App root. */
export interface ScreenTab { key: string; title: string; icon: string }

/** The app bar tabs of a spec: the Screen children of its App root (empty if the root isn't an App). */
export function screensOf(spec: Spec): ScreenTab[] {
  const root = spec.elements[spec.root]
  if (root?.type !== 'App') return []
  return (root.children ?? []).map((k) => {
    const props = spec.elements[k]?.props as { title?: unknown; icon?: unknown } | undefined
    return { key: k, title: String(props?.title ?? k), icon: String(props?.icon ?? 'custom') }
  })
}
