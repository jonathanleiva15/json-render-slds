// Los componentes del catálogo hechos con el markup de los blueprints de SLDS (clases slds-*, íconos de los sprites
// oficiales). La app los dibuja con <Renderer>; ninguno tiene lógica de negocio.
import { Children, createContext, useContext, useState, type ReactNode } from 'react'
import { defineRegistry } from '@json-render/react'
import standard from '@salesforce-ux/design-system/assets/icons/standard-sprite/svg/symbols.svg?url'
import utility from '@salesforce-ux/design-system/assets/icons/utility-sprite/svg/symbols.svg?url'
import { catalogo } from './catalogo'
import { SIN_MARCO } from './marco'

/** Qué pantalla se ve y qué piezas cambiaron en la última actualización (lo pone la app). */
export const Vista = createContext<{
  pantalla: string | null; elegir: (k: string) => void; recientes: Set<string>; titulos: { key: string; titulo: string; icono: string }[]
  /** Un botón de la maqueta no hace nada: la app lo avisa a la vista (un aviso visible, no solo el tooltip). */
  avisarMaqueta: (accion: string) => void
  /** Pestañas que no se muestran (en la vista para el cliente: Setup y el diccionario). */
  ocultas: Set<string>
  /** La pieza que eligieron desde un chip: queda marcada hasta elegir otra. */
  senalada: string | null
  /** «yo»: la leyenda de origen dice «lo dijiste» en vez de «lo dijo el cliente» (cuando el que dicta es el consultor). */
  voz?: 'cliente' | 'yo'
}>({
  pantalla: null, elegir: () => {}, recientes: new Set(), titulos: [], avisarMaqueta: () => {}, ocultas: new Set(), senalada: null,
})

const IconoEstandar = ({ nombre, tam = 'small', titulo }: { nombre: string; tam?: 'small' | 'medium' | 'large'; titulo?: string }) => (
  <span className={`slds-icon_container slds-icon-standard-${nombre.replaceAll('_', '-')}`} title={titulo}>
    <svg className={`slds-icon slds-icon_${tam}`} aria-hidden="true"><use href={`${standard}#${nombre}`} /></svg>
    {titulo && <span className="slds-assistive-text">{titulo}</span>}
  </span>
)
const IconoUtil = ({ nombre, clase = 'slds-icon slds-icon_x-small slds-icon-text-default' }: { nombre: string; clase?: string }) => (
  <svg className={clase} aria-hidden="true"><use href={`${utility}#${nombre}`} /></svg>
)

/** Botón de la maqueta: no hace nada, pero lo dice con un aviso visible (la mesa no veía el tooltip). */
function BotonMaqueta({ texto, clase }: { texto: string; clase: string }) {
  const v = useContext(Vista)
  return <button type="button" className={`slds-button ${clase} my-maqueta-boton`} title="Maqueta: este botón no hace nada" aria-disabled="true" onClick={() => v.avisarMaqueta(texto)}>{texto}</button>
}

const TONO_BADGE: Record<string, string> = { exito: 'slds-theme_success', alerta: 'slds-theme_warning', error: 'slds-theme_error', info: 'slds-badge_inverse', neutro: '' }
const tonoEstado = (v: string) => /asisti[óo]$|resuelto|cerrado|s[íi]$/i.test(v) && !/no asisti/i.test(v) ? 'exito' : /no asisti|vencid|error/i.test(v) ? 'error' : /pendiente|en curso|esperando/i.test(v) ? 'alerta' : 'neutro'

function Badge({ texto, tono }: { texto: string; tono: string }) {
  return <span className={`slds-badge ${TONO_BADGE[tono] ?? ''}`}>{texto}</span>
}

type Campo = { etiqueta: string; tipo: string; valor: string | null; opciones: string[] | null; requerido: boolean | null; ayuda: string | null; origen?: string | null }

/** Marca de «esto lo dijo el cliente», con la cita en el tooltip (y para lectores de pantalla). */
const Dicho = ({ origen }: { origen?: string | null }) => !origen ? null : origen.startsWith('Propuesto') ? <span className="my-etiqueta-ejemplo" title={origen}>propuesto</span> : <span className="my-dicho" title={origen}><IconoUtil nombre="chat" clase="slds-icon slds-icon_xx-small slds-icon-text-default" /><span className="slds-assistive-text">{origen}</span></span>

/** Un valor en modo lectura, según el tipo del campo. */
function Valor({ c }: { c: Campo }) {
  const v = c.valor ?? ''
  if (!v) return <span className="slds-text-color_weak">—</span>
  if (c.tipo === 'lookup') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  if (c.tipo === 'casilla') return <IconoUtil nombre={v === 'true' || v === 'Sí' ? 'check' : 'close'} />
  if (c.tipo === 'estado') return <Badge texto={v} tono={tonoEstado(v)} />
  if (c.tipo === 'email') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  if (c.tipo === 'telefono') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  return <>{v}</>
}

/** Un campo editable (formulario de alta), con el markup de form-element. */
function Entrada({ c, id }: { c: Campo; id: string }) {
  const req = c.requerido ? <abbr className="slds-required" title="obligatorio">* </abbr> : null
  const label = <label className="slds-form-element__label" htmlFor={id}>{req}{c.etiqueta}</label>
  const ayuda = c.ayuda ? <div className="slds-form-element__help">{c.ayuda}</div> : null
  let control: ReactNode
  if (c.tipo === 'picklist' || c.tipo === 'estado') {
    control = <div className="slds-select_container"><select className="slds-select" id={id} defaultValue=""><option value="">--Ninguno--</option>{(c.opciones ?? []).map((o) => <option key={o}>{o}</option>)}</select></div>
  } else if (c.tipo === 'areaTexto') {
    control = <textarea className="slds-textarea" id={id} rows={3} placeholder="" />
  } else if (c.tipo === 'casilla') {
    return <div className="slds-form-element"><div className="slds-form-element__control"><div className="slds-checkbox"><input type="checkbox" id={id} /><label className="slds-checkbox__label" htmlFor={id}><span className="slds-checkbox_faux" /><span className="slds-form-element__label">{c.etiqueta}</span></label></div></div></div>
  } else if (c.tipo === 'lookup') {
    control = <div className="slds-input-has-icon slds-input-has-icon_right"><IconoUtil nombre="search" clase="slds-icon slds-input__icon slds-input__icon_right slds-icon-text-default" /><input className="slds-input" id={id} placeholder={`Buscar ${c.etiqueta.toLowerCase()}…`} /></div>
  } else if (c.tipo === 'fecha' || c.tipo === 'fechaHora') {
    control = <div className="slds-input-has-icon slds-input-has-icon_right"><IconoUtil nombre="event" clase="slds-icon slds-input__icon slds-input__icon_right slds-icon-text-default" /><input className="slds-input" id={id} placeholder={c.tipo === 'fecha' ? 'dd/mm/aaaa' : 'dd/mm/aaaa hh:mm'} /></div>
  } else {
    control = <input className="slds-input" id={id} type={c.tipo === 'email' ? 'email' : c.tipo === 'telefono' ? 'tel' : 'text'} defaultValue={c.valor ?? ''} />
  }
  return <div className="slds-form-element">{label}<div className="slds-form-element__control">{control}</div>{ayuda}</div>
}

const marca = (recientes: Set<string>, ...claves: string[]) => (claves.some((k) => recientes.has(k)) ? ' my-reciente' : '')

const { registry: base } = defineRegistry(catalogo, {
  components: {
    Aplicacion: ({ props, children }) => {
      const v = useContext(Vista)
      const hijos = Children.toArray(children)
      const i = Math.max(0, v.titulos.findIndex((t) => t.key === v.pantalla))
      return (
        <div className="my-app">
          <div className="slds-context-bar">
            <div className="slds-context-bar__primary">
              <div className="slds-context-bar__item slds-context-bar__dropdown-trigger slds-dropdown-trigger slds-dropdown-trigger_hover slds-no-hover">
                <div className="slds-context-bar__icon-action"><IconoUtil nombre="apps" clase="slds-icon slds-icon_small slds-icon-text-default" /></div>
                <span className="slds-context-bar__label-action slds-context-bar__app-name"><span className="slds-truncate">{props.nombre}</span></span>
              </div>
            </div>
            <nav className="slds-context-bar__secondary" role="navigation">
              <ul className="slds-grid">
                {v.titulos.map((t, n) => v.ocultas.has(t.key) ? null : (
                  <li key={t.key} ref={n === i ? (el) => { const nav = el?.closest('nav'); if (!el || !nav) return; const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) nav.scrollLeft += a.left - b.left - 8 } : undefined}
                    className={`slds-context-bar__item${n === i ? ' slds-is-active' : ''}${marca(v.recientes, t.key)}`}>
                    <a href="#" className="slds-context-bar__label-action" aria-current={n === i ? 'page' : undefined} onClick={(e) => { e.preventDefault(); v.elegir(t.key) }}>
                      <span className="slds-truncate">{t.titulo}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="my-lienzo">
            {hijos.length ? hijos[i] : <div className="my-vacio slds-text-color_weak">Todavía no hay pantallas: se arman a medida que se cuenta el proceso del cliente.</div>}
          </div>
        </div>
      )
    },

    Pantalla: ({ props, children, slots }) => {
      const lateral = slots?.lateral, izquierda = slots?.izquierda, cabecera = slots?.cabecera
      const { voz } = useContext(Vista)
      const hayLateral = Children.count(lateral) > 0, hayIzquierda = Children.count(izquierda) > 0
      // las plantillas de Lightning: el lienzo mide 700-1000 px, así que las columnas se arman desde slds-small (480 px)
      const columnas = props.tipo !== 'registro' ? 1 : props.columnas ?? (hayLateral ? 2 : 1)
      return (
        <div className="my-pantalla">
          {props.origen && <div className="my-origen slds-text-body_small"><IconoUtil nombre="chat" clase="slds-icon slds-icon_xx-small slds-icon-text-default" /> {props.origen}</div>}
          {(props.tipo === 'registro' || props.tipo === 'lista') && props.objeto !== 'Campos' && <div className="my-maqueta slds-text-body_small">Maqueta: así se vería con datos cargados. Los registros, las fechas, los valores y los botones son de ejemplo. <IconoUtil nombre="chat" clase="slds-icon slds-icon_xx-small slds-icon-text-default" /> = {voz === 'yo' ? 'lo dijiste' : 'lo dijo el cliente'} (pasa el mouse para ver la frase) · <span className="my-etiqueta-ejemplo">propuesto</span> = lo sugerimos nosotros, falta {voz === 'yo' ? 'confirmarlo con el cliente' : 'que el cliente lo confirme'}.</div>}
          {Children.count(cabecera) > 0 && <div className="my-columna">{cabecera}</div>}
          {columnas >= 3 && (hayIzquierda || hayLateral) ? (
            <div className="slds-grid slds-gutters_small slds-wrap">
              <div className="slds-col slds-size_1-of-1 slds-small-size_3-of-12 my-columna">{izquierda}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_6-of-12 my-columna">{children}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_3-of-12 my-columna">{lateral}</div>
            </div>
          ) : columnas === 2 && (hayLateral || hayIzquierda) ? (
            <div className="slds-grid slds-gutters_small slds-wrap">
              {/* Lightning usa 2/3 y 1/3, pero el lienzo mide la mitad de una pantalla real: a 4/12 la lateral quedaba en 240 px */}
              <div className="slds-col slds-size_1-of-1 slds-small-size_7-of-12 my-columna">{children}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_5-of-12 my-columna">{izquierda}{lateral}</div>
            </div>
          ) : <div className="my-columna">{children}{izquierda}{lateral}</div>}
        </div>
      )
    },

    EncabezadoRegistro: ({ props }) => (
      <div className="slds-page-header slds-page-header_record-home">
        <div className="slds-page-header__row">
          <div className="slds-page-header__col-title">
            <div className="slds-media">
              <div className="slds-media__figure"><IconoEstandar nombre={props.icono} tam="medium" titulo={props.objeto} /></div>
              <div className="slds-media__body">
                <div className="slds-page-header__name">
                  <div className="slds-page-header__name-title">
                    <h1><span>{props.objeto}</span><span className="slds-page-header__title slds-truncate" title={props.titulo}>{props.titulo}</span></h1>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__col-actions">
            <div className="slds-page-header__controls">
              <div className="slds-page-header__control">
                <ul className="slds-button-group-list">
                  {(props.acciones ?? []).map((a, n) => <li key={a}><BotonMaqueta texto={a} clase={n === 0 ? 'slds-button_brand' : 'slds-button_neutral'} /></li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <div className="slds-page-header__row slds-page-header__row_gutters">
          <div className="slds-page-header__col-details">
            <ul className="slds-page-header__detail-row">
              {(props.destacados ?? []).map((d) => (
                <li key={d.etiqueta} className="slds-page-header__detail-block">
                  <div className="slds-text-title slds-truncate" title={d.etiqueta}>{d.etiqueta}</div>
                  <div className="slds-truncate" title={d.valor}>{d.valor}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    ),

    Path: ({ props }) => {
      const etapas = props.etapas ?? []
      const actual = etapas.indexOf(props.actual)
      return (
        <div className="my-bloque">
          <div className="slds-path">
            <div className="slds-grid slds-path__track">
              <div className="slds-grid slds-path__scroller-container">
                <div className="slds-path__scroller">
                  <div className="slds-path__scroller_inner">
                    <ul className="slds-path__nav" role="listbox" aria-orientation="horizontal">
                      {etapas.map((e, n) => (
                        <li key={e} className={`slds-path__item ${n < actual ? 'slds-is-complete' : n === actual ? 'slds-is-current slds-is-active' : 'slds-is-incomplete'}`} role="presentation">
                          <a aria-selected={n === actual} className="slds-path__link" href="#" role="option" tabIndex={n === actual ? 0 : -1} onClick={(ev) => ev.preventDefault()}>
                            <span className="slds-path__stage"><IconoUtil nombre="check" clase="slds-icon slds-icon_x-small" /></span>
                            <span className="slds-path__title">{e}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {props.pendiente && <div className="my-pendiente slds-text-body_small"><IconoUtil nombre="warning" clase="slds-icon slds-icon_xx-small slds-icon-text-warning" /> {props.pendiente}</div>}
        </div>
      )
    },

    DetalleRegistro: ({ props }) => (
      <div className="my-detalle">
        {(props.secciones ?? []).map((s) => (
          <div key={s.titulo} className="slds-section slds-is-open">
            <h3 className="slds-section__title slds-theme_shade"><span className="slds-truncate slds-p-horizontal_small" title={s.titulo}>{s.titulo}</span></h3>
            <div className="slds-section__content">
              <div className="slds-form" role="list">
                <div className="slds-grid slds-wrap">
                  {(s.campos ?? []).map((c) => (
                    <div key={c.etiqueta} className={`slds-col slds-size_1-of-1 slds-small-size_1-of-${props.columnas ?? 2}${c.origen ? ' my-campo-dicho' : ''}`} role="listitem">
                      <div className="slds-form-element slds-form-element_readonly slds-form-element_stacked">
                        <span className="slds-form-element__label">{c.etiqueta} {c.origen ? <Dicho origen={c.origen} /> : <span className="my-etiqueta-ejemplo" title="No lo dijo el cliente: lo propone la solución y el valor es de ejemplo.">propuesto</span>}</span>
                        <div className="slds-form-element__control"><div className={`slds-form-element__static${c.origen ? '' : ' my-ejemplo'}`}><Valor c={c} /></div></div>
                        {c.ayuda && <div className="slds-form-element__help my-ayuda">{c.ayuda}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    ),

    ListaRelacionada: ({ props }) => (
      <article className="slds-card slds-card_boundary my-bloque">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><IconoEstandar nombre={props.icono} tam="small" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title"><span title={props.titulo}>{props.titulo} ({(props.filas ?? []).length}) <Dicho origen={props.origen} /></span></h2></div>
          </header>
        </div>
        {props.compacta ? (
          // columna angosta: un tile por registro (el primer valor es el link, los demás van como etiqueta: valor)
          <div className="slds-card__body slds-card__body_inner">
            <ul className="slds-has-dividers_bottom-space">
              {(props.filas ?? []).map((f, n) => (
                <li key={n} className="slds-item">
                  <article className="slds-tile">
                    <h3 className="slds-truncate" title={f?.[0]}><a href="#" onClick={(e) => e.preventDefault()}>{f?.[0]}</a></h3>
                    <div className="slds-tile__detail slds-text-body_small">
                      {(props.columnas ?? []).slice(1, 4).map((c, m) => (
                        <p key={c} className="slds-truncate" title={`${c}: ${f?.[m + 1] ?? '—'}`}><span className="slds-text-color_weak">{c}:</span> {f?.[m + 1] ?? '—'}</p>
                      ))}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        ) : (
        <div className="slds-card__body my-tabla-scroll">
          <table className="slds-table slds-table_cell-buffer slds-table_bordered slds-no-row-hover">
            <thead><tr className="slds-line-height_reset">{(props.columnas ?? []).map((c) => <th key={c} scope="col"><div className="slds-truncate" title={c}>{c}</div></th>)}</tr></thead>
            <tbody>{(props.filas ?? []).map((f, n) => <tr key={n} className="slds-hint-parent">{(f ?? []).map((v, m) => <td key={m}><div className="slds-truncate">{v}</div></td>)}</tr>)}</tbody>
          </table>
        </div>
        )}
        <footer className="slds-card__footer"><a className="slds-card__footer-action" href="#" onClick={(e) => e.preventDefault()}>Ver todos</a></footer>
      </article>
    ),

    VistaLista: ({ props }) => {
      // el diccionario es para leerlo entero: notas largas sin cortar y scroll horizontal en ventana angosta
      const envolver = props.objeto === 'Diccionario de datos'
      return (
      <div className="my-lista">
        <div className="slds-page-header slds-page-header_object-home">
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-title">
              <div className="slds-media">
                <div className="slds-media__figure"><IconoEstandar nombre={props.icono} tam="medium" /></div>
                <div className="slds-media__body">
                  <div className="slds-page-header__name">
                    <div className="slds-page-header__name-title">
                      <h1><span>{props.objeto}</span><span className="slds-page-header__title slds-truncate">{props.nombreVista} <IconoUtil nombre="down" clase="slds-icon slds-icon_x-small slds-icon-text-default" /></span></h1>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="slds-page-header__col-actions">
              <div className="slds-page-header__controls">
                <div className="slds-page-header__control"><BotonMaqueta texto="Nuevo" clase="slds-button_neutral" /></div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-meta"><p className="slds-page-header__meta-text">{(props.filas ?? []).length} elementos{(props.columnas ?? []).some((c: any) => (c.etiqueta ?? c) === 'Fecha y hora') ? ' · Ordenado por Fecha y hora' : ''}{props.vistas?.length ? ` · Otras vistas: ${props.vistas.filter((v) => v !== props.nombreVista).join(', ')}` : ''}</p></div>
          </div>
        </div>
        <div className="my-tabla-scroll">
        <table className="slds-table slds-table_cell-buffer slds-table_bordered slds-table_striped" role="grid">
          <thead><tr className="slds-line-height_reset">{(props.columnas ?? []).map((c) => <th key={c.etiqueta} scope="col"><div className="slds-truncate" title={c.etiqueta}>{c.etiqueta}</div></th>)}</tr></thead>
          <tbody>
            {(props.filas ?? []).map((f, n) => (
              <tr key={n} className="slds-hint-parent">
                {(f ?? []).map((v, m) => {
                  const t = props.columnas?.[m]?.tipo
                  if (envolver) {
                    const col = props.columnas?.[m]?.etiqueta
                    if (col === 'Nota' || col === 'Valores') return <td key={m} className="slds-cell-wrap"><div className={col === 'Nota' ? 'my-celda-nota' : 'my-celda-valores'}>{v}</div></td>
                    return <td key={m}><div className="my-celda-corta">{v}</div></td>
                  }
                  return <td key={m}><div className="slds-truncate" title={v}>{t === 'estado' ? <Badge texto={v} tono={tonoEstado(v)} /> : m === 0 || t === 'lookup' ? <a href="#" onClick={(e) => e.preventDefault()}>{v}</a> : v}</div></td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    )},

    FormularioAlta: ({ props }) => (
      <section className="slds-modal slds-fade-in-open my-modal-estatico" role="dialog" aria-modal="false" aria-labelledby="alta-titulo">
        <div className="slds-modal__container">
          <div className="slds-modal__header"><h1 id="alta-titulo" className="slds-modal__title slds-hyphenate">{props.titulo}</h1></div>
          <div className="slds-modal__content slds-p-around_medium">
            {(props.secciones ?? []).map((s, i) => (
              <div key={s.titulo} className="slds-section slds-is-open">
                <h3 className="slds-section__title slds-theme_shade"><span className="slds-truncate slds-p-horizontal_small">{s.titulo}</span></h3>
                <div className="slds-section__content">
                  <div className="slds-grid slds-wrap slds-gutters_small">
                    {(s.campos ?? []).map((c, n) => <div key={c.etiqueta} className={`slds-col ${c.tipo === 'areaTexto' ? 'slds-size_1-of-1' : 'slds-size_1-of-2'} slds-m-bottom_small`}><Entrada c={c} id={`alta-${i}-${n}`} /></div>)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="slds-modal__footer">
            <button className="slds-button slds-button_neutral">Cancelar</button>
            <button className="slds-button slds-button_neutral">Guardar y nuevo</button>
            <button className="slds-button slds-button_brand">{props.boton}</button>
          </div>
        </div>
      </section>
    ),

    Tarjeta: ({ props, children }) => (
      <article className={`slds-card slds-card_boundary my-bloque${props.tono === 'alerta' ? ' my-tarjeta-alerta' : ''}`}>
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><IconoEstandar nombre={props.icono} tam="small" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title"><span>{props.titulo}</span></h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          {props.items?.length ? (
            <ul className="slds-has-dividers_bottom-space">
              {props.items.map((it, n) => (
                <li key={n} className="slds-item">
                  <p>{it.texto}</p>
                  {it.detalle && <p className="slds-text-body_small slds-text-color_weak slds-m-top_xx-small">{it.detalle}</p>}
                  {it.quien && <p className="slds-text-body_small slds-m-top_xx-small"><span className="slds-text-color_weak">Lo sabe:</span> {it.quien}</p>}
                </li>
              ))}
            </ul>
          ) : null}
          {props.texto && (props.tono === 'alerta'
            ? <div className="slds-scoped-notification slds-scoped-notification_light slds-media slds-media_center" role="status"><div className="slds-media__figure"><IconoUtil nombre="warning" clase="slds-icon slds-icon_x-small slds-icon-text-warning" /></div><div className="slds-media__body"><p className="my-texto-lineas">{props.texto}</p></div></div>
            : <p className="my-texto-lineas">{props.texto}</p>)}
          {Children.count(children) > 0 && <div className="my-insignias">{children}</div>}
          {props.origen && <p className="my-origen slds-text-body_small slds-m-top_x-small"><IconoUtil nombre="chat" clase="slds-icon slds-icon_xx-small slds-icon-text-default" /> {props.origen}</p>}
        </div>
      </article>
    ),

    Pestanas: ({ props, children }) => {
      const [i, setI] = useState(0)
      const hijos = Children.toArray(children)
      return (
        <div className="slds-tabs_default my-bloque">
          <ul className="slds-tabs_default__nav" role="tablist">
            {(props.pestanas ?? []).map((p, n) => (
              <li key={p} className={`slds-tabs_default__item${n === i ? ' slds-is-active' : ''}`} role="presentation">
                <a className="slds-tabs_default__link" href="#" role="tab" aria-selected={n === i} tabIndex={n === i ? 0 : -1} onClick={(e) => { e.preventDefault(); setI(n) }}>{p}</a>
              </li>
            ))}
          </ul>
          <div className="slds-tabs_default__content slds-show" role="tabpanel">{hijos[i] ?? <p className="slds-text-color_weak slds-p-around_small">Sin contenido todavía.</p>}</div>
        </div>
      )
    },

    Columna: ({ children }) => <div className="my-columna">{children}</div>,

    Insignia: ({ props }) => <Badge texto={props.etiqueta} tono={props.tono} />,

    Indicadores: ({ props }) => (
      <article className="slds-card slds-card_boundary my-bloque">
        {props.titulo && <div className="slds-card__header"><h2 className="slds-card__header-title">{props.titulo}</h2></div>}
        <div className={`slds-card__body slds-card__body_inner${props.titulo ? '' : ' slds-p-top_small'}`}>
          <ul className="my-indicadores">
            {(props.indicadores ?? []).map((k) => (
              <li key={k.etiqueta} className={`my-indicador${k.tono && k.tono !== 'neutro' ? ` my-indicador_${k.tono}` : ''}`}>
                <p className="slds-text-title slds-truncate" title={k.etiqueta}>{k.etiqueta}</p>
                <p className="slds-text-heading_large my-indicador-valor">{k.valor}</p>
                {k.detalle && <p className="slds-text-body_small slds-text-color_weak">{k.detalle}</p>}
              </li>
            ))}
          </ul>
        </div>
      </article>
    ),

    Cronologia: ({ props }) => {
      const ICONO: Record<string, [string, string]> = { tarea: ['task', 'task'], llamada: ['call', 'log_a_call'], correo: ['email', 'email'], evento: ['event', 'event'], nota: ['', 'note'] }
      return (
        <article className="slds-card slds-card_boundary my-bloque">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.titulo}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <ul className="slds-timeline">
              {(props.eventos ?? []).map((ev, n) => {
                const [clase, icono] = ICONO[ev.tipo] ?? ICONO.tarea
                return (
                  <li key={n}>
                    <div className={`slds-timeline__item_expandable${clase ? ` slds-timeline__item_${clase}` : ''}`}>
                      <div className="slds-media">
                        <div className="slds-media__figure">
                          <button type="button" className="slds-button slds-button_icon" title="Maqueta: no se despliega" aria-disabled="true"><IconoUtil nombre="switch" clase="slds-button__icon slds-timeline__details-action-icon" /><span className="slds-assistive-text">Ver el detalle</span></button>
                          <span className="slds-icon_container slds-timeline__icon" title={ev.tipo}><IconoEstandar nombre={icono} tam="small" /></span>
                        </div>
                        <div className="slds-media__body">
                          <div className="slds-grid slds-grid_align-spread slds-timeline__trigger">
                            <h3 className="slds-truncate" title={ev.titulo}><strong>{ev.titulo}</strong></h3>
                            <p className="slds-timeline__date">{ev.fecha}</p>
                          </div>
                          {ev.detalle && <p className="slds-m-horizontal_xx-small slds-text-body_small">{ev.detalle}</p>}
                        </div>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </article>
      )
    },

    Asistente: ({ props }) => {
      const pasos = props.pasos ?? []
      const actual = Math.max(0, pasos.indexOf(props.actual))
      const avance = pasos.length > 1 ? Math.round((actual / (pasos.length - 1)) * 100) : 0
      return (
        <article className="slds-card slds-card_boundary my-bloque">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.titulo}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <div className="slds-progress my-asistente-progreso">
              <ol className="slds-progress__list">
                {pasos.map((p, n) => (
                  <li key={p} className={`slds-progress__item${n < actual ? ' slds-is-completed' : n === actual ? ' slds-is-active' : ''}`}>
                    {n < actual
                      ? <span className="slds-button slds-button_icon slds-progress__marker slds-progress__marker_icon" title={p}><IconoUtil nombre="success" clase="slds-button__icon" /><span className="slds-assistive-text">{p}: completo</span></span>
                      : <span className="slds-progress__marker" title={p}><span className="slds-assistive-text">{p}{n === actual ? ': paso actual' : ''}</span></span>}
                  </li>
                ))}
              </ol>
              <div className="slds-progress-bar slds-progress-bar_x-small" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance} role="progressbar">
                <span className="slds-progress-bar__value" style={{ width: `${avance}%` }}><span className="slds-assistive-text">Avance {avance}%</span></span>
              </div>
            </div>
            <ol className="my-asistente-pasos slds-text-body_small">
              {pasos.map((p, n) => <li key={p} className={n === actual ? 'my-asistente-actual' : 'slds-text-color_weak'}>{n + 1}. {p}</li>)}
            </ol>
            {(props.secciones ?? []).map((s, i) => (
              <section key={s.titulo} className="slds-m-top_small" aria-label={s.titulo}>
                <h3 className="slds-text-title_caps slds-m-bottom_x-small">{s.titulo}</h3>
                <div className="slds-grid slds-wrap slds-gutters_small">
                  {(s.campos ?? []).map((c, n) => <div key={c.etiqueta} className={`slds-col ${c.tipo === 'areaTexto' ? 'slds-size_1-of-1' : 'slds-size_1-of-2'} slds-m-bottom_small`}><Entrada c={c} id={`paso-${i}-${n}`} /></div>)}
                </div>
              </section>
            ))}
          </div>
          <footer className="slds-card__footer my-asistente-pie">
            <BotonMaqueta texto="Anterior" clase="slds-button_neutral" />
            <BotonMaqueta texto={actual === pasos.length - 1 ? props.boton : 'Siguiente'} clase="slds-button_brand" />
          </footer>
        </article>
      )
    },

    GuiaEtapa: ({ props }) => (
      <div className="my-bloque slds-path__coach my-guia-etapa">
        <h2 className="slds-path__coach-title slds-text-title_caps slds-m-bottom_small">Etapa: {props.etapa}</h2>
        <div className="slds-grid slds-wrap slds-gutters_small">
          <div className="slds-col slds-size_1-of-1 slds-small-size_1-of-2">
            <h3 className="slds-text-title slds-m-bottom_x-small">Campos clave</h3>
            <dl className="my-guia-campos">
              {(props.campos ?? []).map((c) => (
                <div key={c.etiqueta}><dt className="slds-form-element__label">{c.requerido ? <abbr className="slds-required" title="obligatorio">* </abbr> : null}{c.etiqueta}</dt><dd className="slds-form-element__static"><Valor c={c} /></dd></div>
              ))}
            </dl>
          </div>
          <div className="slds-col slds-size_1-of-1 slds-small-size_1-of-2">
            <h3 className="slds-text-title slds-m-bottom_x-small">Consejos para esta etapa</h3>
            <div className="slds-path__guidance-content slds-text-longform"><p className="my-texto-lineas">{props.guia}</p></div>
          </div>
        </div>
      </div>
    ),

    Kanban: ({ props }) => (
      <div className="my-bloque">
        <div className="slds-page-header slds-page-header_object-home">
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-title">
              <div className="slds-media">
                <div className="slds-media__figure"><IconoEstandar nombre={props.icono} tam="medium" /></div>
                <div className="slds-media__body"><div className="slds-page-header__name"><div className="slds-page-header__name-title"><h1><span>{props.objeto}</span><span className="slds-page-header__title slds-truncate">Kanban</span></h1></div></div></div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__row"><div className="slds-page-header__col-meta"><p className="slds-page-header__meta-text">Agrupado por {props.agrupadoPor}</p></div></div>
        </div>
        <div className="my-kanban">
          {(props.columnas ?? []).map((col) => (
            <section key={col.titulo} className="my-kanban-columna" aria-label={col.titulo}>
              <header className="my-kanban-cabecera">
                <h3 className="slds-text-title_caps slds-truncate" title={col.titulo}>{col.titulo} ({(col.tarjetas ?? []).length})</h3>
                {col.total && <p className="slds-text-body_small slds-text-color_weak">{col.total}</p>}
              </header>
              <ul className="my-kanban-tarjetas">
                {(col.tarjetas ?? []).map((t) => (
                  <li key={t.titulo} className="slds-tile my-kanban-tarjeta">
                    <h4 className="slds-truncate" title={t.titulo}><a href="#" onClick={(e) => e.preventDefault()}>{t.titulo}</a></h4>
                    <div className="slds-tile__detail">
                      <ul className="slds-list_vertical slds-text-body_small">{(t.lineas ?? []).map((l) => <li key={l} className="slds-truncate" title={l}>{l}</li>)}</ul>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    ),

    Resumen360: ({ props }) => (
      <article className="slds-card slds-card_boundary my-bloque">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><IconoUtil nombre="sparkles" clase="slds-icon slds-icon_small slds-icon-text-default" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title">{props.titulo}</h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          <p className="my-texto-lineas">{props.resumen}</p>
          {(props.puntos ?? []).length > 0 && <ul className="slds-list_dotted slds-m-top_x-small">{props.puntos.map((p) => <li key={p}>{p}</li>)}</ul>}
          <p className="slds-text-body_small slds-text-color_weak slds-m-top_small">Generado por IA a partir de {props.fuente}. Revísalo antes de usarlo.</p>
        </div>
      </article>
    ),

    // blueprint Chat (slds-chat): el usuario a la derecha y el agente a la izquierda, como el panel de Agentforce
    PanelAgente: ({ props }) => (
      <article className="slds-card slds-card_boundary my-bloque">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><IconoUtil nombre="agent_astro" clase="slds-icon slds-icon_small slds-icon-text-default" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title">{props.titulo}</h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          <section className="slds-chat" role="log" aria-label={props.titulo}>
            <ul className="slds-chat-list">
              {(props.mensajes ?? []).map((m, i) => (
                <li key={i} className={`slds-chat-listitem slds-chat-listitem_${m.de === 'usuario' ? 'outbound' : 'inbound'}`}>
                  <div className="slds-chat-message">
                    <div className="slds-chat-message__body">
                      <div className={`slds-chat-message__text slds-chat-message__text_${m.de === 'usuario' ? 'outbound' : 'inbound'}`}><span>{m.texto}</span></div>
                      <div className="slds-chat-message__meta">{m.de === 'usuario' ? 'Tú' : 'Agente'}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          {(props.sugerencias ?? []).length > 0 && (
            <div className="slds-m-top_small">
              <p className="slds-text-body_small slds-text-color_weak slds-m-bottom_xx-small">Puedes preguntarle:</p>
              <ul className="slds-has-dividers_bottom-space">{props.sugerencias!.map((s) => <li key={s} className="slds-item"><BotonMaqueta texto={s} clase="slds-button_reset slds-text-link" /></li>)}</ul>
            </div>
          )}
          <div className="slds-form-element slds-m-top_small">
            <label className="slds-assistive-text" htmlFor="my-agente-caja">Escribe tu pregunta</label>
            <div className="slds-form-element__control"><input id="my-agente-caja" className="slds-input" placeholder="Pregúntale al agente sobre este registro" readOnly /></div>
          </div>
          <p className="slds-text-body_small slds-text-color_weak slds-m-top_x-small">Agentforce responde con los datos del registro. Revisa lo que te dice antes de usarlo.</p>
        </div>
      </article>
    ),

    Faltantes: ({ props }) => {
      const pct = props.total ? Math.round((props.completos / props.total) * 100) : 0
      return (
        <article className="slds-card slds-card_boundary my-bloque">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.titulo}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <div className="slds-grid slds-grid_align-spread slds-text-body_small slds-m-bottom_xx-small"><span>{props.completos} de {props.total} campos completos</span><span>{pct}%</span></div>
            <div className="slds-progress-bar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} role="progressbar">
              <span className="slds-progress-bar__value" style={{ width: `${pct}%` }}><span className="slds-assistive-text">Avance {pct}%</span></span>
            </div>
            {(props.faltan ?? []).length > 0 && (
              <div className="slds-scoped-notification slds-scoped-notification_light slds-media slds-m-top_small" role="status">
                <div className="slds-media__figure"><IconoUtil nombre="warning" clase="slds-icon slds-icon_x-small slds-icon-text-warning" /></div>
                <div className="slds-media__body">
                  <p className="slds-m-bottom_xx-small">Te falta completar:</p>
                  <ul className="slds-list_dotted">{props.faltan.map((f) => <li key={f}>{f}</li>)}</ul>
                </div>
              </div>
            )}
          </div>
        </article>
      )
    },
  },
})

/**
 * Cada pieza va en un contenedor que sabe su clave en el spec: así la pieza recién armada (o la que eligieron desde un
 * chip) brilla y se puede centrar. La app y las pantallas no se envuelven (son el marco, no piezas).
 */
export const registry = Object.fromEntries(Object.entries(base).map(([nombre, C]) => {
  if (SIN_MARCO.has(nombre)) return [nombre, C]
  const Comp = C as unknown as (p: any) => ReactNode
  function ConMarco(p: any) {
    const v = useContext(Vista)
    // json-render no le pasa la clave al componente: va en las props (`conClaves`, src/marco.ts)
    const k: string | undefined = p.element?.props?.clave
    return <div className={`my-pieza${k && v.recientes.has(k) ? ' my-reciente' : ''}${k && k === v.senalada ? ' my-senalada' : ''}`} data-clave={k}><Comp {...p} /></div>
  }
  ConMarco.displayName = `Pieza(${nombre})`
  return [nombre, ConMarco]
})) as typeof base
