// The one-liner: render a spec as an SLDS mockup with sane defaults. It wires the state store, the element keys, the
// app bar tabs and the View context for you. For full control, use `useSldsView` or wire the pieces by hand.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createStateStore, JSONUIProvider, Renderer, type StateStore } from '@json-render/react'
import type { Spec } from '@json-render/core'
import { registry, View, type ViewState } from './registry'
import { SldsCanvas } from './SldsCanvas'
import { screensOf, withKeys } from './keys'

/** Options of {@link useSldsView} (all optional). */
export interface SldsViewOptions {
  /** Called when someone clicks a button in the mockup (mockup buttons do nothing else). */
  onAction?: (label: string) => void
  /** Show the mockup annotations (legend banner and "proposed" tags). Default: false. */
  annotations?: boolean
  /** Key of the Screen to show first. Default: the first one. */
  initialScreen?: string
  /** Key of a piece to outline. Default: none. */
  highlighted?: string | null
  /** Keys of the pieces that just changed: they glow for a moment. Default: none. */
  recent?: Set<string>
  /** Keys of screen tabs to hide. Default: none. */
  hidden?: Set<string>
  /** Who wrote the `source` notes, for the annotations legend. Default: 'client'. */
  speaker?: ViewState['speaker']
}

/** What {@link useSldsView} returns: everything `<Renderer>` and `<View.Provider>` need. */
export interface SldsView {
  /** The spec with `props.elementKey` on every piece (see `withKeys`). */
  spec: Spec
  /** The memoized View context value. */
  view: ViewState
  /** A json-render state store, created once. */
  store: StateStore
}

const EMPTY = new Set<string>()

/**
 * Builds the View context value for a spec with sane defaults: keys the spec, lists the screen tabs, keeps the
 * selected screen in state and memoizes the result (a new identity on every render would redraw every piece).
 */
export function useSldsView(spec: Spec, options: SldsViewOptions = {}): SldsView {
  const { initialScreen, annotations = false, highlighted = null, recent = EMPTY, hidden = EMPTY, speaker } = options
  const store = useMemo(() => createStateStore({}), [])
  const keyed = useMemo(() => withKeys(spec), [spec])
  const screens = useMemo(() => screensOf(keyed), [keyed])
  const [screen, setScreen] = useState<string | null>(initialScreen ?? null)
  // keep the latest callback without changing the context identity
  const onAction = useRef(options.onAction)
  useEffect(() => { onAction.current = options.onAction })
  const view = useMemo<ViewState>(() => ({
    screen: screen ?? screens[0]?.key ?? null, select: setScreen, screens, recent, hidden, highlighted, speaker, annotations,
    onMockupAction: (label) => onAction.current?.(label),
  }), [screen, screens, recent, hidden, highlighted, speaker, annotations])
  return { spec: keyed, view, store }
}

/** Props of {@link SldsMockup}: a spec plus the {@link SldsViewOptions}. */
export interface SldsMockupProps extends SldsViewOptions {
  /** The json-render spec. Its root is an `App` with `Screen` children, or any single component. */
  spec: Spec
  /** Height of the canvas (an iframe). Default: 600. */
  height?: CSSProperties['height']
  /** Accessible title of the iframe. Default: "Salesforce mockup". */
  title?: string
  /** Zoom factor for the mockup. Default: 1. */
  scale?: number
  className?: string
  style?: CSSProperties
}

/** Renders a spec as an SLDS mockup inside an isolated iframe, with sane defaults. */
export function SldsMockup({ spec, height = 600, title = 'Salesforce mockup', scale, className, style, ...options }: SldsMockupProps) {
  const { spec: keyed, view, store } = useSldsView(spec, options)
  return (
    <div className={className} style={{ height, ...style }}>
      <SldsCanvas title={title} scale={scale}>
        <JSONUIProvider registry={registry} store={store}>
          <View.Provider value={view}>
            {/* fixed loading: flipping it redraws the whole tree and no component uses it */}
            <Renderer spec={keyed} registry={registry} loading={false} />
          </View.Provider>
        </JSONUIProvider>
      </SldsCanvas>
    </div>
  )
}
