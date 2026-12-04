// The canvas where the Salesforce mockups are drawn. It's an iframe so the SLDS CSS (which restyles body, buttons,
// tables and sets a 13 px base font) doesn't touch your app, and so your app's CSS doesn't distort the mockups: they
// have to look like Salesforce. Components are mounted through a React portal, so they share the app's state and
// context; React listens to the iframe document's events on its own.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import sldsUrl from '@salesforce-ux/design-system/assets/styles/salesforce-lightning-design-system.min.css?url'
import canvasCss from './canvas.css?inline'

/** Props of {@link SldsCanvas}. */
export interface SldsCanvasProps {
  /** Accessible title of the iframe. */
  title: string
  children: ReactNode
  /** Called with the iframe's document once it's ready (and with null on unmount). */
  onDocument?: (d: Document | null) => void
  /** Zoom factor for the mockup, for example to follow your app's font size setting, so it doesn't stay at 13 px. */
  scale?: number
}

/** An iframe with the SLDS CSS loaded; `children` render inside it through a portal. */
export function SldsCanvas({ title, children, onDocument, scale = 1 }: SldsCanvasProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [body, setBody] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const f = frame.current
    if (!f) return
    const setup = () => {
      const d = f.contentDocument
      if (!d) return
      d.documentElement.lang = 'en'
      d.head.innerHTML = ''
      const link = d.createElement('link')
      link.rel = 'stylesheet'
      link.href = new URL(sldsUrl, window.location.href).href
      const style = d.createElement('style')
      style.textContent = canvasCss
      d.head.append(link, style)
      d.body.innerHTML = ''
      const root = d.createElement('div')
      root.id = 'canvas'
      d.body.append(root)
      // Esc inside the canvas also closes your app's dialogs, and shortcuts (Ctrl+K, Ctrl+B…) keep working.
      d.addEventListener('keydown', (e) => {
        // a plain key on a mockup control belongs to that control (Space, Enter): don't forward it
        const onControl = e.target instanceof Element && e.target.closest('button, a, input, select, textarea')
        if (onControl && !e.ctrlKey && !e.metaKey && e.key !== 'Escape') return
        window.dispatchEvent(new KeyboardEvent('keydown', e))
      })
      setBody(root)
      onDocument?.(d)
    }
    if (f.contentDocument?.readyState === 'complete') setup()
    f.addEventListener('load', setup)
    return () => { f.removeEventListener('load', setup); onDocument?.(null) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (body) body.ownerDocument.documentElement.style.zoom = String(scale) }, [body, scale])

  return (
    <>
      <iframe ref={frame} title={title} src="about:blank" style={{ display: 'block', width: '100%', height: '100%', border: 0, background: '#f3f3f3' }} />
      {body && createPortal(children, body)}
    </>
  )
}
