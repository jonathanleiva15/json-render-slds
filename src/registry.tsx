// The catalog's components, built with the markup of the SLDS blueprints (slds-* classes, icons from the official
// sprites). Your app draws them with <Renderer>; none of them has business logic.
import { Children, createContext, useContext, useState, type ReactNode } from 'react'
import { defineRegistry } from '@json-render/react'
import standard from '@salesforce-ux/design-system/assets/icons/standard-sprite/svg/symbols.svg?url'
import utility from '@salesforce-ux/design-system/assets/icons/utility-sprite/svg/symbols.svg?url'
import { catalog } from './catalog'
import { UNFRAMED_TYPES, type ScreenTab } from './keys'

/** What the app tells the mockup: which screen is shown and which pieces to highlight. Memoize it (see the README). */
export interface ViewState {
  /** Key of the Screen element being shown (null = the first one). */
  screen: string | null
  /** Called when someone clicks a screen tab in the app bar. */
  select: (key: string) => void
  /** Keys of the pieces that changed in the last update: they glow for a moment. */
  recent: Set<string>
  /** The app bar's tabs, in order (see `screensOf`). */
  screens: ScreenTab[]
  /** Mockup buttons do nothing: the app is told so it can show a visible notice (not just the tooltip). */
  onMockupAction: (action: string) => void
  /** Screen tabs that are not shown (for example, internal screens in a client-facing view). */
  hidden: Set<string>
  /** The piece someone pointed at: it stays outlined until another one is picked. */
  highlighted: string | null
  /**
   * Mockup annotations, off by default: a legend banner on record and list screens ("Mockup: this is how it would
   * look…") and a "proposed" tag, in grey, on every detail field without a `source`.
   */
  annotations?: boolean
  /** 'consultant': the source legend says "you said it" instead of "the client said it" (when the consultant dictates). */
  speaker?: 'client' | 'consultant'
}

/** React context with the {@link ViewState}. Wrap the `<Renderer>` in `<View.Provider value={…}>`. */
export const View = createContext<ViewState>({
  screen: null, select: () => {}, recent: new Set(), screens: [], onMockupAction: () => {}, hidden: new Set(), highlighted: null,
})

const StandardIcon = ({ name, size = 'small', title }: { name: string; size?: 'small' | 'medium' | 'large'; title?: string }) => (
  <span className={`slds-icon_container slds-icon-standard-${name.replaceAll('_', '-')}`} title={title}>
    <svg className={`slds-icon slds-icon_${size}`} aria-hidden="true"><use href={`${standard}#${name}`} /></svg>
    {title && <span className="slds-assistive-text">{title}</span>}
  </span>
)
const UtilityIcon = ({ name, className = 'slds-icon slds-icon_x-small slds-icon-text-default' }: { name: string; className?: string }) => (
  <svg className={className} aria-hidden="true"><use href={`${utility}#${name}`} /></svg>
)

/** A mockup button: it does nothing, but says so with a visible notice (people didn't notice the tooltip). */
function MockupButton({ label, className }: { label: string; className: string }) {
  const v = useContext(View)
  return <button type="button" className={`slds-button ${className} my-mockup-button`} title="Mockup: this button does nothing" aria-disabled="true" onClick={() => v.onMockupAction(label)}>{label}</button>
}

const BADGE_TONE: Record<string, string> = { success: 'slds-theme_success', warning: 'slds-theme_warning', error: 'slds-theme_error', info: 'slds-badge_inverse', neutral: '' }
const statusTone = (v: string) => /attended$|resolved|closed|yes$/i.test(v) && !/not attended/i.test(v) ? 'success' : /not attended|overdue|error/i.test(v) ? 'error' : /pending|in progress|waiting/i.test(v) ? 'warning' : 'neutral'

function Badge({ label, tone }: { label: string; tone: string }) {
  return <span className={`slds-badge ${BADGE_TONE[tone] ?? ''}`}>{label}</span>
}

type Field = { label: string; type: string; value?: string | null; options?: string[] | null; required?: boolean | null; helpText?: string | null; source?: string | null }

/** "The client said this" marker, with the quote in the tooltip (and for screen readers). */
const SourceMark = ({ source }: { source?: string | null }) => !source ? null : source.startsWith('Proposed') ? <span className="my-proposed-tag" title={source}>proposed</span> : <span className="my-said" title={source}><UtilityIcon name="chat" className="slds-icon slds-icon_xx-small slds-icon-text-default" /><span className="slds-assistive-text">{source}</span></span>

/** A read-only value, by field type. */
function Value({ f }: { f: Field }) {
  const v = f.value ?? ''
  if (!v) return <span className="slds-text-color_weak">—</span>
  if (f.type === 'lookup') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  if (f.type === 'checkbox') return <UtilityIcon name={v === 'true' || v === 'Yes' ? 'check' : 'close'} />
  if (f.type === 'status') return <Badge label={v} tone={statusTone(v)} />
  if (f.type === 'email') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  if (f.type === 'phone') return <a href="#" onClick={(e) => e.preventDefault()}>{v}</a>
  return <>{v}</>
}

/** An editable field (create form, wizard), with the form-element markup. */
function Input({ f, id }: { f: Field; id: string }) {
  const req = f.required ? <abbr className="slds-required" title="required">* </abbr> : null
  const label = <label className="slds-form-element__label" htmlFor={id}>{req}{f.label}</label>
  const help = f.helpText ? <div className="slds-form-element__help">{f.helpText}</div> : null
  let control: ReactNode
  if (f.type === 'picklist' || f.type === 'status') {
    control = <div className="slds-select_container"><select className="slds-select" id={id} defaultValue=""><option value="">--None--</option>{(f.options ?? []).map((o) => <option key={o}>{o}</option>)}</select></div>
  } else if (f.type === 'textArea') {
    control = <textarea className="slds-textarea" id={id} rows={3} placeholder="" />
  } else if (f.type === 'checkbox') {
    return <div className="slds-form-element"><div className="slds-form-element__control"><div className="slds-checkbox"><input type="checkbox" id={id} /><label className="slds-checkbox__label" htmlFor={id}><span className="slds-checkbox_faux" /><span className="slds-form-element__label">{f.label}</span></label></div></div></div>
  } else if (f.type === 'lookup') {
    control = <div className="slds-input-has-icon slds-input-has-icon_right"><UtilityIcon name="search" className="slds-icon slds-input__icon slds-input__icon_right slds-icon-text-default" /><input className="slds-input" id={id} placeholder={`Search ${f.label}…`} /></div>
  } else if (f.type === 'date' || f.type === 'dateTime') {
    control = <div className="slds-input-has-icon slds-input-has-icon_right"><UtilityIcon name="event" className="slds-icon slds-input__icon slds-input__icon_right slds-icon-text-default" /><input className="slds-input" id={id} placeholder={f.type === 'date' ? 'mm/dd/yyyy' : 'mm/dd/yyyy hh:mm'} /></div>
  } else {
    control = <input className="slds-input" id={id} type={f.type === 'email' ? 'email' : f.type === 'phone' ? 'tel' : 'text'} defaultValue={f.value ?? ''} />
  }
  return <div className="slds-form-element">{label}<div className="slds-form-element__control">{control}</div>{help}</div>
}

const recentClass = (recent: Set<string>, ...keys: string[]) => (keys.some((k) => recent.has(k)) ? ' my-recent' : '')

const { registry: base } = defineRegistry(catalog, {
  components: {
    App: ({ props, children }) => {
      const v = useContext(View)
      const kids = Children.toArray(children)
      const i = Math.max(0, v.screens.findIndex((t) => t.key === v.screen))
      return (
        <div className="my-app">
          <div className="slds-context-bar">
            <div className="slds-context-bar__primary">
              <div className="slds-context-bar__item slds-context-bar__dropdown-trigger slds-dropdown-trigger slds-dropdown-trigger_hover slds-no-hover">
                <div className="slds-context-bar__icon-action"><UtilityIcon name="apps" className="slds-icon slds-icon_small slds-icon-text-default" /></div>
                <span className="slds-context-bar__label-action slds-context-bar__app-name"><span className="slds-truncate">{props.name}</span></span>
              </div>
            </div>
            <nav className="slds-context-bar__secondary" role="navigation">
              <ul className="slds-grid">
                {v.screens.map((t, n) => v.hidden.has(t.key) ? null : (
                  <li key={t.key} ref={n === i ? (el) => { const nav = el?.closest('nav'); if (!el || !nav) return; const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect(); if (a.left < b.left || a.right > b.right) nav.scrollLeft += a.left - b.left - 8 } : undefined}
                    className={`slds-context-bar__item${n === i ? ' slds-is-active' : ''}${recentClass(v.recent, t.key)}`}>
                    <a href="#" className="slds-context-bar__label-action" aria-current={n === i ? 'page' : undefined} onClick={(e) => { e.preventDefault(); v.select(t.key) }}>
                      <span className="slds-truncate">{t.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="my-canvas">
            {kids.length ? kids[i] : <div className="my-empty slds-text-color_weak">No screens yet: they get built as the client's process is described.</div>}
          </div>
        </div>
      )
    },

    Screen: ({ props, children, slots }) => {
      const sidebar = slots?.sidebar, left = slots?.left, header = slots?.header
      const { speaker, annotations } = useContext(View)
      const hasSidebar = Children.count(sidebar) > 0, hasLeft = Children.count(left) > 0
      // Lightning page templates: the canvas is 700-1000 px wide, so the columns start at slds-small (480 px)
      const columns = props.type !== 'record' ? 1 : props.columns ?? (hasSidebar ? 2 : 1)
      return (
        <div className="my-screen">
          {props.source && <div className="my-source slds-text-body_small"><UtilityIcon name="chat" className="slds-icon slds-icon_xx-small slds-icon-text-default" /> {props.source}</div>}
          {annotations && (props.type === 'record' || props.type === 'list') && props.object !== 'Fields' && <div className="my-mockup-note slds-text-body_small">Mockup: this is how it would look with data. Records, dates, values and buttons are samples. <UtilityIcon name="chat" className="slds-icon slds-icon_xx-small slds-icon-text-default" /> = {speaker === 'consultant' ? 'you said it' : 'the client said it'} (hover to see the quote) · <span className="my-proposed-tag">proposed</span> = our suggestion, {speaker === 'consultant' ? 'still to be confirmed with the client' : 'waiting for the client to confirm'}.</div>}
          {Children.count(header) > 0 && <div className="my-column">{header}</div>}
          {columns >= 3 && (hasLeft || hasSidebar) ? (
            <div className="slds-grid slds-gutters_small slds-wrap">
              <div className="slds-col slds-size_1-of-1 slds-small-size_3-of-12 my-column">{left}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_6-of-12 my-column">{children}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_3-of-12 my-column">{sidebar}</div>
            </div>
          ) : columns === 2 && (hasSidebar || hasLeft) ? (
            <div className="slds-grid slds-gutters_small slds-wrap">
              {/* Lightning uses 2/3 and 1/3, but the canvas is half a real screen wide: at 4/12 the sidebar was 240 px */}
              <div className="slds-col slds-size_1-of-1 slds-small-size_7-of-12 my-column">{children}</div>
              <div className="slds-col slds-size_1-of-1 slds-small-size_5-of-12 my-column">{left}{sidebar}</div>
            </div>
          ) : <div className="my-column">{children}{left}{sidebar}</div>}
        </div>
      )
    },

    RecordHeader: ({ props }) => (
      <div className="slds-page-header slds-page-header_record-home">
        <div className="slds-page-header__row">
          <div className="slds-page-header__col-title">
            <div className="slds-media">
              <div className="slds-media__figure"><StandardIcon name={props.icon} size="medium" title={props.object} /></div>
              <div className="slds-media__body">
                <div className="slds-page-header__name">
                  <div className="slds-page-header__name-title">
                    <h1><span>{props.object}</span><span className="slds-page-header__title slds-truncate" title={props.title}>{props.title}</span></h1>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__col-actions">
            <div className="slds-page-header__controls">
              <div className="slds-page-header__control">
                <ul className="slds-button-group-list">
                  {(props.actions ?? []).map((a, n) => <li key={a}><MockupButton label={a} className={n === 0 ? 'slds-button_brand' : 'slds-button_neutral'} /></li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
        <div className="slds-page-header__row slds-page-header__row_gutters">
          <div className="slds-page-header__col-details">
            <ul className="slds-page-header__detail-row">
              {(props.highlights ?? []).map((d) => (
                <li key={d.label} className="slds-page-header__detail-block">
                  <div className="slds-text-title slds-truncate" title={d.label}>{d.label}</div>
                  <div className="slds-truncate" title={d.value}>{d.value}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    ),

    Path: ({ props }) => {
      const stages = props.stages ?? []
      const current = stages.indexOf(props.current)
      return (
        <div className="my-block">
          <div className="slds-path">
            <div className="slds-grid slds-path__track">
              <div className="slds-grid slds-path__scroller-container">
                <div className="slds-path__scroller">
                  <div className="slds-path__scroller_inner">
                    <ul className="slds-path__nav" role="listbox" aria-orientation="horizontal">
                      {stages.map((s, n) => (
                        <li key={s} className={`slds-path__item ${n < current ? 'slds-is-complete' : n === current ? 'slds-is-current slds-is-active' : 'slds-is-incomplete'}`} role="presentation">
                          <a aria-selected={n === current} className="slds-path__link" href="#" role="option" tabIndex={n === current ? 0 : -1} onClick={(ev) => ev.preventDefault()}>
                            <span className="slds-path__stage"><UtilityIcon name="check" className="slds-icon slds-icon_x-small" /></span>
                            <span className="slds-path__title">{s}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {props.pendingNote && <div className="my-pending slds-text-body_small"><UtilityIcon name="warning" className="slds-icon slds-icon_xx-small slds-icon-text-warning" /> {props.pendingNote}</div>}
        </div>
      )
    },

    RecordDetail: ({ props }) => {
      const { annotations } = useContext(View)
      return (
      <div className="my-detail">
        {(props.sections ?? []).map((s) => (
          <div key={s.title} className="slds-section slds-is-open">
            <h3 className="slds-section__title slds-theme_shade"><span className="slds-truncate slds-p-horizontal_small" title={s.title}>{s.title}</span></h3>
            <div className="slds-section__content">
              <div className="slds-form" role="list">
                <div className="slds-grid slds-wrap">
                  {(s.fields ?? []).map((f) => (
                    <div key={f.label} className={`slds-col slds-size_1-of-1 slds-small-size_1-of-${props.columns ?? 2}${annotations && f.source ? ' my-field-said' : ''}`} role="listitem">
                      <div className="slds-form-element slds-form-element_readonly slds-form-element_stacked">
                        <span className="slds-form-element__label">{f.label} {f.source ? <SourceMark source={f.source} /> : annotations ? <span className="my-proposed-tag" title="No source: proposed, and the value is a sample.">proposed</span> : null}</span>
                        <div className="slds-form-element__control"><div className={`slds-form-element__static${annotations && !f.source ? ' my-sample' : ''}`}><Value f={f} /></div></div>
                        {f.helpText && <div className="slds-form-element__help my-help">{f.helpText}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
    },

    RelatedList: ({ props }) => (
      <article className="slds-card slds-card_boundary my-block">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><StandardIcon name={props.icon} size="small" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title"><span title={props.title}>{props.title} ({(props.rows ?? []).length}) <SourceMark source={props.source} /></span></h2></div>
          </header>
        </div>
        {props.compact ? (
          // narrow column: one tile per record (the first value is the link, the rest go as label: value)
          <div className="slds-card__body slds-card__body_inner">
            <ul className="slds-has-dividers_bottom-space">
              {(props.rows ?? []).map((r, n) => (
                <li key={n} className="slds-item">
                  <article className="slds-tile">
                    <h3 className="slds-truncate" title={r?.[0]}><a href="#" onClick={(e) => e.preventDefault()}>{r?.[0]}</a></h3>
                    <div className="slds-tile__detail slds-text-body_small">
                      {(props.columns ?? []).slice(1, 4).map((c, m) => (
                        <p key={c} className="slds-truncate" title={`${c}: ${r?.[m + 1] ?? '—'}`}><span className="slds-text-color_weak">{c}:</span> {r?.[m + 1] ?? '—'}</p>
                      ))}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        ) : (
        <div className="slds-card__body my-table-scroll">
          <table className="slds-table slds-table_cell-buffer slds-table_bordered slds-no-row-hover">
            <thead><tr className="slds-line-height_reset">{(props.columns ?? []).map((c) => <th key={c} scope="col"><div className="slds-truncate" title={c}>{c}</div></th>)}</tr></thead>
            <tbody>{(props.rows ?? []).map((r, n) => <tr key={n} className="slds-hint-parent">{(r ?? []).map((v, m) => <td key={m}><div className="slds-truncate">{v}</div></td>)}</tr>)}</tbody>
          </table>
        </div>
        )}
        <footer className="slds-card__footer"><a className="slds-card__footer-action" href="#" onClick={(e) => e.preventDefault()}>View All</a></footer>
      </article>
    ),

    ListView: ({ props }) => {
      // the data dictionary is meant to be read in full: long notes wrap and the table scrolls sideways in a narrow window
      const wrap = props.object === 'Data dictionary'
      return (
      <div className="my-list">
        <div className="slds-page-header slds-page-header_object-home">
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-title">
              <div className="slds-media">
                <div className="slds-media__figure"><StandardIcon name={props.icon} size="medium" /></div>
                <div className="slds-media__body">
                  <div className="slds-page-header__name">
                    <div className="slds-page-header__name-title">
                      <h1><span>{props.object}</span><span className="slds-page-header__title slds-truncate">{props.viewName} <UtilityIcon name="down" className="slds-icon slds-icon_x-small slds-icon-text-default" /></span></h1>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="slds-page-header__col-actions">
              <div className="slds-page-header__controls">
                <div className="slds-page-header__control"><MockupButton label="New" className="slds-button_neutral" /></div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-meta"><p className="slds-page-header__meta-text">{(props.rows ?? []).length} items{(props.columns ?? []).some((c: any) => (c.label ?? c) === 'Date and time') ? ' · Sorted by Date and time' : ''}{props.views?.length ? ` · Other views: ${props.views.filter((v) => v !== props.viewName).join(', ')}` : ''}</p></div>
          </div>
        </div>
        <div className="my-table-scroll">
        <table className="slds-table slds-table_cell-buffer slds-table_bordered slds-table_striped" role="grid">
          <thead><tr className="slds-line-height_reset">{(props.columns ?? []).map((c) => <th key={c.label} scope="col"><div className="slds-truncate" title={c.label}>{c.label}</div></th>)}</tr></thead>
          <tbody>
            {(props.rows ?? []).map((r, n) => (
              <tr key={n} className="slds-hint-parent">
                {(r ?? []).map((v, m) => {
                  const t = props.columns?.[m]?.type
                  if (wrap) {
                    const col = props.columns?.[m]?.label
                    if (col === 'Note' || col === 'Values') return <td key={m} className="slds-cell-wrap"><div className={col === 'Note' ? 'my-cell-note' : 'my-cell-values'}>{v}</div></td>
                    return <td key={m}><div className="my-cell-short">{v}</div></td>
                  }
                  return <td key={m}><div className="slds-truncate" title={v}>{t === 'status' ? <Badge label={v} tone={statusTone(v)} /> : m === 0 || t === 'lookup' ? <a href="#" onClick={(e) => e.preventDefault()}>{v}</a> : v}</div></td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    )},

    CreateForm: ({ props }) => (
      <section className="slds-modal slds-fade-in-open my-static-modal" role="dialog" aria-modal="false" aria-labelledby="create-form-title">
        <div className="slds-modal__container">
          <div className="slds-modal__header"><h1 id="create-form-title" className="slds-modal__title slds-hyphenate">{props.title}</h1></div>
          <div className="slds-modal__content slds-p-around_medium">
            {(props.sections ?? []).map((s, i) => (
              <div key={s.title} className="slds-section slds-is-open">
                <h3 className="slds-section__title slds-theme_shade"><span className="slds-truncate slds-p-horizontal_small">{s.title}</span></h3>
                <div className="slds-section__content">
                  <div className="slds-grid slds-wrap slds-gutters_small">
                    {(s.fields ?? []).map((f, n) => <div key={f.label} className={`slds-col ${f.type === 'textArea' ? 'slds-size_1-of-1' : 'slds-size_1-of-2'} slds-m-bottom_small`}><Input f={f} id={`create-${i}-${n}`} /></div>)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="slds-modal__footer">
            <button className="slds-button slds-button_neutral">Cancel</button>
            <button className="slds-button slds-button_neutral">Save &amp; New</button>
            <button className="slds-button slds-button_brand">{props.submitLabel}</button>
          </div>
        </div>
      </section>
    ),

    Card: ({ props, children }) => (
      <article className={`slds-card slds-card_boundary my-block${props.tone === 'warning' ? ' my-card-warning' : ''}`}>
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><StandardIcon name={props.icon} size="small" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title"><span>{props.title}</span></h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          {props.items?.length ? (
            <ul className="slds-has-dividers_bottom-space">
              {props.items.map((it, n) => (
                <li key={n} className="slds-item">
                  <p>{it.text}</p>
                  {it.detail && <p className="slds-text-body_small slds-text-color_weak slds-m-top_xx-small">{it.detail}</p>}
                  {it.knownBy && <p className="slds-text-body_small slds-m-top_xx-small"><span className="slds-text-color_weak">Who knows:</span> {it.knownBy}</p>}
                </li>
              ))}
            </ul>
          ) : null}
          {props.text && (props.tone === 'warning'
            ? <div className="slds-scoped-notification slds-scoped-notification_light slds-media slds-media_center" role="status"><div className="slds-media__figure"><UtilityIcon name="warning" className="slds-icon slds-icon_x-small slds-icon-text-warning" /></div><div className="slds-media__body"><p className="my-multiline">{props.text}</p></div></div>
            : <p className="my-multiline">{props.text}</p>)}
          {Children.count(children) > 0 && <div className="my-badges">{children}</div>}
          {props.source && <p className="my-source slds-text-body_small slds-m-top_x-small"><UtilityIcon name="chat" className="slds-icon slds-icon_xx-small slds-icon-text-default" /> {props.source}</p>}
        </div>
      </article>
    ),

    Tabs: ({ props, children }) => {
      const [i, setI] = useState(0)
      const kids = Children.toArray(children)
      return (
        <div className="slds-tabs_default my-block">
          <ul className="slds-tabs_default__nav" role="tablist">
            {(props.tabs ?? []).map((t, n) => (
              <li key={t} className={`slds-tabs_default__item${n === i ? ' slds-is-active' : ''}`} role="presentation">
                <a className="slds-tabs_default__link" href="#" role="tab" aria-selected={n === i} tabIndex={n === i ? 0 : -1} onClick={(e) => { e.preventDefault(); setI(n) }}>{t}</a>
              </li>
            ))}
          </ul>
          <div className="slds-tabs_default__content slds-show" role="tabpanel">{kids[i] ?? <p className="slds-text-color_weak slds-p-around_small">No content yet.</p>}</div>
        </div>
      )
    },

    Column: ({ children }) => <div className="my-column">{children}</div>,

    Badge: ({ props }) => <Badge label={props.label} tone={props.tone} />,

    Metrics: ({ props }) => (
      <article className="slds-card slds-card_boundary my-block">
        {props.title && <div className="slds-card__header"><h2 className="slds-card__header-title">{props.title}</h2></div>}
        <div className={`slds-card__body slds-card__body_inner${props.title ? '' : ' slds-p-top_small'}`}>
          <ul className="my-metrics">
            {(props.metrics ?? []).map((k) => (
              <li key={k.label} className={`my-metric${k.tone && k.tone !== 'neutral' ? ` my-metric_${k.tone}` : ''}`}>
                <p className="slds-text-title slds-truncate" title={k.label}>{k.label}</p>
                <p className="slds-text-heading_large my-metric-value">{k.value}</p>
                {k.detail && <p className="slds-text-body_small slds-text-color_weak">{k.detail}</p>}
              </li>
            ))}
          </ul>
        </div>
      </article>
    ),

    ActivityTimeline: ({ props }) => {
      // event type → [slds-timeline__item_* modifier, standard icon]
      const ICON: Record<string, [string, string]> = { task: ['task', 'task'], call: ['call', 'log_a_call'], email: ['email', 'email'], event: ['event', 'event'], note: ['', 'note'] }
      return (
        <article className="slds-card slds-card_boundary my-block">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.title}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <ul className="slds-timeline">
              {(props.events ?? []).map((ev, n) => {
                const [modifier, icon] = ICON[ev.type] ?? ICON.task
                return (
                  <li key={n}>
                    <div className={`slds-timeline__item_expandable${modifier ? ` slds-timeline__item_${modifier}` : ''}`}>
                      <div className="slds-media">
                        <div className="slds-media__figure">
                          <button type="button" className="slds-button slds-button_icon" title="Mockup: doesn't expand" aria-disabled="true"><UtilityIcon name="switch" className="slds-button__icon slds-timeline__details-action-icon" /><span className="slds-assistive-text">Show details</span></button>
                          <span className="slds-icon_container slds-timeline__icon" title={ev.type}><StandardIcon name={icon} size="small" /></span>
                        </div>
                        <div className="slds-media__body">
                          <div className="slds-grid slds-grid_align-spread slds-timeline__trigger">
                            <h3 className="slds-truncate" title={ev.title}><strong>{ev.title}</strong></h3>
                            <p className="slds-timeline__date">{ev.date}</p>
                          </div>
                          {ev.detail && <p className="slds-m-horizontal_xx-small slds-text-body_small">{ev.detail}</p>}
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

    Wizard: ({ props }) => {
      const steps = props.steps ?? []
      const current = Math.max(0, steps.indexOf(props.current))
      const progress = steps.length > 1 ? Math.round((current / (steps.length - 1)) * 100) : 0
      return (
        <article className="slds-card slds-card_boundary my-block">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.title}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <div className="slds-progress my-wizard-progress">
              <ol className="slds-progress__list">
                {steps.map((s, n) => (
                  <li key={s} className={`slds-progress__item${n < current ? ' slds-is-completed' : n === current ? ' slds-is-active' : ''}`}>
                    {n < current
                      ? <span className="slds-button slds-button_icon slds-progress__marker slds-progress__marker_icon" title={s}><UtilityIcon name="success" className="slds-button__icon" /><span className="slds-assistive-text">{s}: complete</span></span>
                      : <span className="slds-progress__marker" title={s}><span className="slds-assistive-text">{s}{n === current ? ': current step' : ''}</span></span>}
                  </li>
                ))}
              </ol>
              <div className="slds-progress-bar slds-progress-bar_x-small" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} role="progressbar">
                <span className="slds-progress-bar__value" style={{ width: `${progress}%` }}><span className="slds-assistive-text">Progress {progress}%</span></span>
              </div>
            </div>
            <ol className="my-wizard-steps slds-text-body_small">
              {steps.map((s, n) => <li key={s} className={n === current ? 'my-wizard-current' : 'slds-text-color_weak'}>{n + 1}. {s}</li>)}
            </ol>
            {(props.sections ?? []).map((s, i) => (
              <section key={s.title} className="slds-m-top_small" aria-label={s.title}>
                <h3 className="slds-text-title_caps slds-m-bottom_x-small">{s.title}</h3>
                <div className="slds-grid slds-wrap slds-gutters_small">
                  {(s.fields ?? []).map((f, n) => <div key={f.label} className={`slds-col ${f.type === 'textArea' ? 'slds-size_1-of-1' : 'slds-size_1-of-2'} slds-m-bottom_small`}><Input f={f} id={`step-${i}-${n}`} /></div>)}
                </div>
              </section>
            ))}
          </div>
          <footer className="slds-card__footer my-wizard-footer">
            <MockupButton label="Previous" className="slds-button_neutral" />
            <MockupButton label={current === steps.length - 1 ? props.submitLabel : 'Next'} className="slds-button_brand" />
          </footer>
        </article>
      )
    },

    StageGuidance: ({ props }) => (
      <div className="my-block slds-path__coach my-stage-guidance">
        <h2 className="slds-path__coach-title slds-text-title_caps slds-m-bottom_small">Stage: {props.stage}</h2>
        <div className="slds-grid slds-wrap slds-gutters_small">
          <div className="slds-col slds-size_1-of-1 slds-small-size_1-of-2">
            <h3 className="slds-text-title slds-m-bottom_x-small">Key fields</h3>
            <dl className="my-guidance-fields">
              {(props.fields ?? []).map((f) => (
                <div key={f.label}><dt className="slds-form-element__label">{f.required ? <abbr className="slds-required" title="required">* </abbr> : null}{f.label}</dt><dd className="slds-form-element__static"><Value f={f} /></dd></div>
              ))}
            </dl>
          </div>
          <div className="slds-col slds-size_1-of-1 slds-small-size_1-of-2">
            <h3 className="slds-text-title slds-m-bottom_x-small">Guidance for this stage</h3>
            <div className="slds-path__guidance-content slds-text-longform"><p className="my-multiline">{props.guidance}</p></div>
          </div>
        </div>
      </div>
    ),

    Kanban: ({ props }) => (
      <div className="my-block">
        <div className="slds-page-header slds-page-header_object-home">
          <div className="slds-page-header__row">
            <div className="slds-page-header__col-title">
              <div className="slds-media">
                <div className="slds-media__figure"><StandardIcon name={props.icon} size="medium" /></div>
                <div className="slds-media__body"><div className="slds-page-header__name"><div className="slds-page-header__name-title"><h1><span>{props.object}</span><span className="slds-page-header__title slds-truncate">Kanban</span></h1></div></div></div>
              </div>
            </div>
          </div>
          <div className="slds-page-header__row"><div className="slds-page-header__col-meta"><p className="slds-page-header__meta-text">Grouped by {props.groupBy}</p></div></div>
        </div>
        <div className="my-kanban">
          {(props.columns ?? []).map((col) => (
            <section key={col.title} className="my-kanban-column" aria-label={col.title}>
              <header className="my-kanban-header">
                <h3 className="slds-text-title_caps slds-truncate" title={col.title}>{col.title} ({(col.cards ?? []).length})</h3>
                {col.total && <p className="slds-text-body_small slds-text-color_weak">{col.total}</p>}
              </header>
              <ul className="my-kanban-cards">
                {(col.cards ?? []).map((t) => (
                  <li key={t.title} className="slds-tile my-kanban-card">
                    <h4 className="slds-truncate" title={t.title}><a href="#" onClick={(e) => e.preventDefault()}>{t.title}</a></h4>
                    <div className="slds-tile__detail">
                      <ul className="slds-list_vertical slds-text-body_small">{(t.lines ?? []).map((l) => <li key={l} className="slds-truncate" title={l}>{l}</li>)}</ul>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    ),

    RecordSummary: ({ props }) => (
      <article className="slds-card slds-card_boundary my-block">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><UtilityIcon name="sparkles" className="slds-icon slds-icon_small slds-icon-text-default" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title">{props.title}</h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          <p className="my-multiline">{props.summary}</p>
          {(props.keyPoints ?? []).length > 0 && <ul className="slds-list_dotted slds-m-top_x-small">{props.keyPoints.map((p) => <li key={p}>{p}</li>)}</ul>}
          <p className="slds-text-body_small slds-text-color_weak slds-m-top_small">AI-generated from {props.basedOn}. Review it before you use it.</p>
        </div>
      </article>
    ),

    // Chat blueprint (slds-chat): the user on the right and the agent on the left, like the Agentforce panel
    AgentPanel: ({ props }) => (
      <article className="slds-card slds-card_boundary my-block">
        <div className="slds-card__header slds-grid">
          <header className="slds-media slds-media_center slds-has-flexi-truncate">
            <div className="slds-media__figure"><UtilityIcon name="agent_astro" className="slds-icon slds-icon_small slds-icon-text-default" /></div>
            <div className="slds-media__body"><h2 className="slds-card__header-title">{props.title}</h2></div>
          </header>
        </div>
        <div className="slds-card__body slds-card__body_inner">
          <section className="slds-chat" role="log" aria-label={props.title}>
            <ul className="slds-chat-list">
              {(props.messages ?? []).map((m, i) => (
                <li key={i} className={`slds-chat-listitem slds-chat-listitem_${m.from === 'user' ? 'outbound' : 'inbound'}`}>
                  <div className="slds-chat-message">
                    <div className="slds-chat-message__body">
                      <div className={`slds-chat-message__text slds-chat-message__text_${m.from === 'user' ? 'outbound' : 'inbound'}`}><span>{m.text}</span></div>
                      <div className="slds-chat-message__meta">{m.from === 'user' ? 'You' : 'Agent'}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          {(props.suggestions ?? []).length > 0 && (
            <div className="slds-m-top_small">
              <p className="slds-text-body_small slds-text-color_weak slds-m-bottom_xx-small">You can ask:</p>
              <ul className="slds-has-dividers_bottom-space">{props.suggestions!.map((s) => <li key={s} className="slds-item"><MockupButton label={s} className="slds-button_reset slds-text-link" /></li>)}</ul>
            </div>
          )}
          <div className="slds-form-element slds-m-top_small">
            <label className="slds-assistive-text" htmlFor="my-agent-input">Type your question</label>
            <div className="slds-form-element__control"><input id="my-agent-input" className="slds-input" placeholder="Ask the agent about this record" readOnly /></div>
          </div>
          <p className="slds-text-body_small slds-text-color_weak slds-m-top_x-small">Agentforce answers with the record's data. Check what it says before you use it.</p>
        </div>
      </article>
    ),

    MissingFields: ({ props }) => {
      const pct = props.total ? Math.round((props.completed / props.total) * 100) : 0
      return (
        <article className="slds-card slds-card_boundary my-block">
          <div className="slds-card__header"><h2 className="slds-card__header-title">{props.title}</h2></div>
          <div className="slds-card__body slds-card__body_inner">
            <div className="slds-grid slds-grid_align-spread slds-text-body_small slds-m-bottom_xx-small"><span>{props.completed} of {props.total} fields complete</span><span>{pct}%</span></div>
            <div className="slds-progress-bar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} role="progressbar">
              <span className="slds-progress-bar__value" style={{ width: `${pct}%` }}><span className="slds-assistive-text">Progress {pct}%</span></span>
            </div>
            {(props.missing ?? []).length > 0 && (
              <div className="slds-scoped-notification slds-scoped-notification_light slds-media slds-m-top_small" role="status">
                <div className="slds-media__figure"><UtilityIcon name="warning" className="slds-icon slds-icon_x-small slds-icon-text-warning" /></div>
                <div className="slds-media__body">
                  <p className="slds-m-bottom_xx-small">Still missing:</p>
                  <ul className="slds-list_dotted">{props.missing.map((m) => <li key={m}>{m}</li>)}</ul>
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
 * The React registry (`defineRegistry`) for the {@link catalog}. Each piece is wrapped in a container that knows its
 * key in the spec, so the piece that was just built (or the one someone pointed at) glows and can be scrolled into
 * view. The app, screens and columns are not wrapped (they are the frame, not pieces).
 */
export const registry = Object.fromEntries(Object.entries(base).map(([name, C]) => {
  if (UNFRAMED_TYPES.has(name)) return [name, C]
  const Comp = C as unknown as (p: any) => ReactNode
  function Framed(p: any) {
    const v = useContext(View)
    // json-render doesn't pass the key to the component: it travels in the props (`withKeys`, src/keys.ts)
    const k: string | undefined = p.element?.props?.elementKey
    return <div className={`my-piece${k && v.recent.has(k) ? ' my-recent' : ''}${k && k === v.highlighted ? ' my-highlighted' : ''}`} data-element-key={k}><Comp {...p} /></div>
  }
  Framed.displayName = `Piece(${name})`
  return [name, Framed]
})) as typeof base
