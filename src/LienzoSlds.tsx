// El lienzo donde se dibujan las maquetas de Salesforce. Va en un iframe para que el CSS de SLDS (que pisa body, botones,
// tablas y la letra base de 13 px) no toque el shell, y para que el shell (Tailwind, letra Grande) no deforme las maquetas:
// tienen que verse como Salesforce. Los componentes se montan con un portal de React, así que comparten el estado y el
// contexto de la app; React escucha los eventos del documento del iframe por su cuenta.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import sldsUrl from '@salesforce-ux/design-system/assets/styles/salesforce-lightning-design-system.min.css?url'
import lienzoCss from './lienzo.css?inline'

/** `escala` agranda la maqueta con la letra de la app (Apariencia): con «Más grande» la maqueta no se queda en 13 px. */
export function LienzoSlds({ titulo, children, onDocumento, escala = 1 }: { titulo: string; children: ReactNode; onDocumento?: (d: Document | null) => void; escala?: number }) {
  const marco = useRef<HTMLIFrameElement>(null)
  const [cuerpo, setCuerpo] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const f = marco.current
    if (!f) return
    const preparar = () => {
      const d = f.contentDocument
      if (!d) return
      d.documentElement.lang = 'es'
      d.head.innerHTML = ''
      const link = d.createElement('link')
      link.rel = 'stylesheet'
      link.href = new URL(sldsUrl, window.location.href).href
      const estilo = d.createElement('style')
      estilo.textContent = lienzoCss
      d.head.append(link, estilo)
      d.body.innerHTML = ''
      const raiz = d.createElement('div')
      raiz.id = 'lienzo'
      d.body.append(raiz)
      // Esc dentro del lienzo también cierra los diálogos del shell, y los atajos (Ctrl+K, Ctrl+B…) siguen andando.
      d.addEventListener('keydown', (e) => {
        // una tecla suelta sobre un botón de la maqueta es para el botón (Espacio, Enter): no se reenvía
        const enControl = e.target instanceof Element && e.target.closest('button, a, input, select, textarea')
        if (enControl && !e.ctrlKey && !e.metaKey && e.key !== 'Escape') return
        window.dispatchEvent(new KeyboardEvent('keydown', e))
      })
      setCuerpo(raiz)
      onDocumento?.(d)
    }
    if (f.contentDocument?.readyState === 'complete') preparar()
    f.addEventListener('load', preparar)
    return () => { f.removeEventListener('load', preparar); onDocumento?.(null) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (cuerpo) cuerpo.ownerDocument.documentElement.style.zoom = String(escala) }, [cuerpo, escala])

  return (
    <>
      <iframe ref={marco} title={titulo} src="about:blank" style={{ display: 'block', width: '100%', height: '100%', border: 0, background: '#f3f3f3' }} />
      {cuerpo && createPortal(children, cuerpo)}
    </>
  )
}
