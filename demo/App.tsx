import { useState } from 'react'
import { useUIStream } from '@json-render/react'
import { EXAMPLES, SldsMockup } from '../src'

const GROUPS = ['Screens', 'Pieces', 'Variants', 'Patterns'] as const

export function App() {
  const [id, setId] = useState(EXAMPLES[0].id)
  const [variant, setVariant] = useState(0)
  const [live, setLive] = useState(false)
  const [annotations, setAnnotations] = useState(false)
  const e = EXAMPLES.find((x) => x.id === id) ?? EXAMPLES[0]
  const still = e.variants[variant]?.spec
  const { spec: streamed, isStreaming, error, send } = useUIStream({ api: '/api/build' })
  const select = (next: string, v = 0) => { setId(next); setVariant(v); setLive(false) }
  const build = () => { setLive(true); void send('build', { id: e.id, variant }) }
  const spec = live ? streamed : still ?? null

  return (
    <div className="demo">
      <nav className="demo-list" aria-label="Components">
        <h1>json-render + SLDS</h1>
        {GROUPS.map((g) => (
          <section key={g}>
            <h2>{g}</h2>
            {EXAMPLES.filter((x) => x.group === g && x.variants.length).map((x) => (
              <button key={x.id} type="button" aria-current={x.id === e.id ? 'page' : undefined} onClick={() => select(x.id)}>{x.name}</button>
            ))}
          </section>
        ))}
      </nav>
      <main className="demo-detail">
        <header>
          <div className="demo-title"><strong>{e.name}</strong><span>SLDS: {e.slds}</span></div>
          <p>{e.description}</p>
          <div className="demo-actions">
            {e.variants.length > 1 && e.variants.map((v, n) => (
              <button key={v.name} type="button" aria-pressed={n === variant} onClick={() => select(e.id, n)}>{v.name}</button>
            ))}
            <label className="demo-toggle"><input type="checkbox" checked={annotations} onChange={(ev) => setAnnotations(ev.target.checked)} /> Annotations</label>
            <button type="button" className="demo-primary" onClick={build} disabled={isStreaming}>{isStreaming ? 'Building…' : 'Watch it build (streaming)'}</button>
          </div>
          {error && <p role="alert">{error.message}</p>}
        </header>
        <div className="demo-canvas">
          {spec?.root ? <SldsMockup key={`${e.id}-${variant}`} spec={spec} height="100%" title={`Example: ${e.name}`} annotations={annotations} speaker="consultant" /> : null}
        </div>
      </main>
    </div>
  )
}
