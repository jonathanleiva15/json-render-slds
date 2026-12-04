import { useMemo, useState } from 'react'
import { createStateStore, JSONUIProvider, Renderer, useUIStream } from '@json-render/react'
import type { Spec } from '@json-render/core'
import { BIBLIOTECA, titulosDe } from '../ejemplos'
import { conClaves } from '../marco'
import { registry, Vista } from '../registro'
import { LienzoSlds } from '../LienzoSlds'

const GRUPOS = ['Pantallas', 'Piezas', 'Variantes', 'Patrones del equipo'] as const
const sinAviso = () => {}

function Maqueta({ spec }: { spec: Spec }) {
  const store = useMemo(() => createStateStore({}), [])
  const titulos = useMemo(() => titulosDe(spec), [spec])
  const [pantalla, setPantalla] = useState<string | null>(null)
  // el contexto memoizado: si cambia de identidad en cada render, todas las piezas se redibujan (ver README)
  const vista = useMemo(() => ({ pantalla: pantalla ?? titulos[0]?.key ?? null, elegir: setPantalla, recientes: new Set<string>(), titulos,
    avisarMaqueta: sinAviso, ocultas: new Set<string>(), senalada: null, voz: 'yo' as const }), [pantalla, titulos])
  return (
    <JSONUIProvider registry={registry} store={store}>
      <Vista.Provider value={vista}>
        {/* loading fijo: su cambio redibuja todo el árbol y ningún componente lo usa */}
        <Renderer spec={spec} registry={registry} loading={false} />
      </Vista.Provider>
    </JSONUIProvider>
  )
}

export function App() {
  const [id, setId] = useState(BIBLIOTECA[0].id)
  const [variante, setVariante] = useState(0)
  const [vivo, setVivo] = useState(false)
  const e = BIBLIOTECA.find((x) => x.id === id) ?? BIBLIOTECA[0]
  const fija = e.variantes[variante]?.spec
  const { spec: armado, isStreaming, error, send } = useUIStream({ api: '/api/armar' })
  const elegir = (nuevo: string, v = 0) => { setId(nuevo); setVariante(v); setVivo(false) }
  const armar = () => { setVivo(true); void send('armar', { id: e.id, variante }) }
  const spec = vivo ? armado : fija ? conClaves(fija) : null

  return (
    <div className="demo">
      <nav className="demo-lista" aria-label="Componentes">
        <h1>json-render + SLDS</h1>
        {GRUPOS.map((g) => (
          <section key={g}>
            <h2>{g}</h2>
            {BIBLIOTECA.filter((x) => x.grupo === g && x.variantes.length).map((x) => (
              <button key={x.id} type="button" aria-current={x.id === e.id ? 'page' : undefined} onClick={() => elegir(x.id)}>{x.nombre}</button>
            ))}
          </section>
        ))}
      </nav>
      <main className="demo-detalle">
        <header>
          <div className="demo-titulo"><strong>{e.nombre}</strong><span>SLDS: {e.slds}</span></div>
          <p>{e.que}</p>
          <div className="demo-acciones">
            {e.variantes.length > 1 && e.variantes.map((v, n) => (
              <button key={v.nombre} type="button" aria-pressed={n === variante} onClick={() => elegir(e.id, n)}>{v.nombre}</button>
            ))}
            <button type="button" className="demo-primario" onClick={armar} disabled={isStreaming}>{isStreaming ? 'Armando…' : 'Ver cómo se arma en streaming'}</button>
          </div>
          {error && <p role="alert">{error.message}</p>}
        </header>
        <div className="demo-lienzo">
          {spec?.root ? <LienzoSlds key={`${e.id}-${variante}`} titulo={`Ejemplo: ${e.nombre}`}><Maqueta spec={spec} /></LienzoSlds> : null}
        </div>
      </main>
    </div>
  )
}
