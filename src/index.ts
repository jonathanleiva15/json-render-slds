// Public API of json-render-slds. This is TypeScript source meant for a bundler such as Vite: the registry and the
// canvas import the SLDS CSS and icon sprites with `?url` / `?inline`.

// The quick path: one component (or one hook) that renders a spec with sane defaults.
export { SldsMockup, useSldsView, type SldsMockupProps, type SldsViewOptions, type SldsView } from './SldsMockup'
// The json-render catalog (components, props and descriptions), its enums, and prop-level validation with the
// element types inferred from it.
export { catalog, ICONS, FIELD_TYPES, validateSpec, type SpecError, type SldsElement, type SldsProps } from './catalog'
// The React registry and the View context that drives it.
export { registry, View, type ViewState } from './registry'
// The iframe canvas with the SLDS CSS.
export { SldsCanvas, type SldsCanvasProps } from './SldsCanvas'
// Spec helpers: element keys in `props.elementKey` (for highlighting) and the app bar tabs.
export { withKeys, screensOf, UNFRAMED_TYPES, type ScreenTab } from './keys'
// Streaming: spec diffs as JSON patches, a live `Response` for `useUIStream`, and the partial-JSON cutter.
export { diffPatches, liveResponse, type LiveResponse } from './streaming/patches'
export { JsonCutter } from './streaming/partial'
// The example gallery used by the demo.
export { EXAMPLES, type ExampleEntry, type Variant, type Generator } from './examples'
