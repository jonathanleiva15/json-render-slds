// The json-render catalog: the SLDS components a model (or your own code) can use, and their props (zod). It doesn't
// import React, so a server (for example the Vite dev server) can also use it to build the prompt.
import { defineCatalog, type Spec } from '@json-render/core'
import { schema } from '@json-render/react/schema'
import { z } from 'zod'

/** The SLDS standard icons the catalog accepts for `icon` props (all of them exist in the standard sprite). Use these in specs. */
export const ICONS = [
  'account', 'contact', 'case', 'event', 'service_appointment', 'work_order', 'asset_object', 'product', 'call',
  'email', 'lead', 'opportunity', 'task', 'service_resource', 'entitlement', 'messaging_session', 'voice_call',
  'business_hours', 'maintenance_plan', 'custom',
] as const
const icon = z.enum(ICONS)

/** Field types a record detail, form or wizard can show. */
export const FIELD_TYPES = [
  'text', 'textArea', 'picklist', 'date', 'dateTime', 'lookup', 'currency', 'number', 'checkbox', 'phone',
  'email', 'status',
] as const

const field = z.object({
  label: z.string(),
  type: z.enum(FIELD_TYPES),
  value: z.string().nullish(),
  options: z.array(z.string()).nullish(),
  required: z.boolean().nullish(),
  helpText: z.string().nullish(),
  /** Optional note on where this field came from (for example a quote from a meeting). */
  source: z.string().nullish(),
})

const section = z.object({ title: z.string(), fields: z.array(field) })
const tone = z.enum(['success', 'warning', 'error', 'info', 'neutral'])

/** The catalog (`defineCatalog`): 20 SLDS components, their props and the descriptions the model reads. */
export const catalog = defineCatalog(schema, {
  components: {
    App: {
      props: z.object({ name: z.string(), client: z.string().nullish() }),
      slots: ['default'],
      description:
        'The single root of the spec. The Lightning app (navigation bar); client = optional customer name. Its children are ONLY Screen elements, one per screen to build.',
    },
    Screen: {
      props: z.object({
        title: z.string(),
        type: z.enum(['record', 'list', 'create', 'home']),
        object: z.string(),
        icon,
        source: z.string().nullish(),
        /** Page columns (Lightning page template): 1, 2 (detail + sidebar) or 3 (left + detail + sidebar). */
        columns: z.number().nullish(),
      }),
      slots: ['default', 'sidebar', 'header', 'left'],
      description:
        'A Salesforce screen. title like "Service Appointment · record page". type record = record page (header: RecordHeader and Path at full width; children: Tabs with the detail; sidebar: Card and Tabs with the related lists; left, only with 3 columns: RelatedList). type list = list view (child: ListView). type create = create form (child: CreateForm). source = optional note on where this screen came from.',
    },
    RecordHeader: {
      props: z.object({
        object: z.string(),
        title: z.string(),
        icon,
        highlights: z.array(z.object({ label: z.string(), value: z.string() })),
        actions: z.array(z.string()),
      }),
      slots: [],
      description: 'Record page header: object name, record name, up to 5 highlighted fields and action buttons.',
    },
    Path: {
      props: z.object({ stages: z.array(z.string()), current: z.string(), pendingNote: z.string().nullish() }),
      slots: [],
      description:
        'Path with the record\'s stages (statuses). current = the stage in progress. pendingNote = optional note, for example when the stages are not confirmed yet.',
    },
    RecordDetail: {
      props: z.object({ sections: z.array(section), columns: z.number().nullish() }),
      slots: [],
      description:
        'Record detail in sections of typed fields (text, picklist with options, date, dateTime, lookup, currency, number, checkbox, phone, email, status). value = made-up sample data.',
    },
    RelatedList: {
      props: z.object({
        title: z.string(),
        icon,
        columns: z.array(z.string()),
        rows: z.array(z.array(z.string())),
        source: z.string().nullish(),
        /** In a narrow column (sidebar or left) each record is a tile, like in Lightning; otherwise, a table. */
        compact: z.boolean().nullish(),
      }),
      slots: [],
      description: 'Related list in a card: related records (columns and 2 to 3 sample rows). compact = tiles for the sidebar column. source = optional note on where it came from.',
    },
    ListView: {
      props: z.object({
        object: z.string(),
        icon,
        viewName: z.string(),
        views: z.array(z.string()).nullish(),
        columns: z.array(z.object({ label: z.string(), type: z.enum(FIELD_TYPES) })),
        rows: z.array(z.array(z.string())),
      }),
      slots: [],
      description:
        'List view with the object header, a view selector and a table (slds-table). 4 to 6 sample rows; in status columns the value shows as a badge.',
    },
    CreateForm: {
      props: z.object({ object: z.string(), title: z.string(), sections: z.array(section), submitLabel: z.string() }),
      slots: [],
      description: 'Create form ("New X" modal): sections of editable fields; required adds the red asterisk.',
    },
    Card: {
      props: z.object({
        title: z.string(), icon, text: z.string().nullish(), tone: tone.nullish(), source: z.string().nullish(),
        /** A list instead of a paragraph: each item with its detail and who knows the answer (open questions). */
        items: z.array(z.object({ text: z.string(), detail: z.string().nullish(), knownBy: z.string().nullish() })).nullish(),
      }),
      slots: ['default'],
      description:
        'SLDS card with a text or a list of items. With tone warning it works as an open-questions list (each item with its detail and who knows the answer). source = optional note on where it came from.',
    },
    Tabs: {
      props: z.object({ tabs: z.array(z.string()) }),
      slots: ['default'],
      description: 'SLDS tabs. Child n shows in tab n (for example Details = RecordDetail, Related = RelatedList).',
    },
    Column: {
      props: z.object({}),
      slots: ['default'],
      description: 'Stacks its children (for example, the related lists in the Related tab).',
    },
    Badge: {
      props: z.object({ label: z.string(), tone }),
      slots: [],
      description: 'Status badge (for example SLA, channel, "Attended").',
    },

    // Common record-page patterns (KPIs, timeline, wizard, stage guidance, Kanban, AI summary, agent panel), built
    // from SLDS blueprints.
    Metrics: {
      props: z.object({
        title: z.string().nullish(),
        metrics: z.array(z.object({ label: z.string(), value: z.string(), detail: z.string().nullish(), tone: tone.nullish() })),
      }),
      slots: [],
      description: 'A strip of metrics (KPIs): label, big number and a line of context. At the top of a record page, a home page or a list.',
    },
    ActivityTimeline: {
      props: z.object({
        title: z.string(),
        events: z.array(z.object({ type: z.enum(['task', 'call', 'email', 'event', 'note']), title: z.string(), date: z.string(), detail: z.string().nullish() })),
      }),
      slots: [],
      description: 'Activity timeline: the record\'s tasks, calls, emails, events and notes, newest first.',
    },
    Wizard: {
      props: z.object({ title: z.string(), steps: z.array(z.string()), current: z.string(), sections: z.array(section), submitLabel: z.string() }),
      slots: [],
      description: 'Multi-step wizard (Screen Flow): progress indicator at the top, the current step\'s fields and the Previous / Next buttons.',
    },
    StageGuidance: {
      props: z.object({ stage: z.string(), fields: z.array(field), guidance: z.string() }),
      slots: [],
      description: 'Guidance for the path stage (Path coaching): the current stage\'s key fields and tips to move forward.',
    },
    Kanban: {
      props: z.object({
        object: z.string(),
        icon,
        groupBy: z.string(),
        columns: z.array(z.object({ title: z.string(), total: z.string().nullish(), cards: z.array(z.object({ title: z.string(), lines: z.array(z.string()) })) })),
      }),
      slots: [],
      description: 'Kanban view of a list: one column per value (stage, status) with record cards.',
    },
    RecordSummary: {
      props: z.object({ title: z.string(), summary: z.string(), keyPoints: z.array(z.string()), basedOn: z.string() }),
      slots: [],
      description: 'AI-written record summary (Agentforce / Prompt Builder): a paragraph, the key points and what it\'s based on.',
    },
    AgentPanel: {
      props: z.object({
        title: z.string(),
        messages: z.array(z.object({ from: z.enum(['user', 'agent']), text: z.string() })),
        suggestions: z.array(z.string()).nullish(),
      }),
      slots: [],
      description: 'Agentforce panel on the record page: a sample chat with the agent about the record, suggested questions and the input box.',
    },
    MissingFields: {
      props: z.object({ title: z.string(), completed: z.number(), total: z.number(), missing: z.array(z.string()) }),
      slots: [],
      description: '"Still missing": a progress bar and the list of fields still needed to move to the next stage or submit for approval.',
    },
  },
  actions: {},
})

// Prop-level validation. `catalog.validate(spec)` checks the spec structure (root, elements, children) but not each
// element's props; `validateSpec` also runs every element's props through its component's zod schema.

type Components = typeof catalog.data.components

/** Props of one catalog component, inferred from its zod schema (for example `SldsProps<'RecordHeader'>`). */
export type SldsProps<T extends keyof Components> = z.infer<Components[T]['props']>

/** A spec element typed by the catalog: a discriminated union by `type`, with the props each component expects. */
export type SldsElement = {
  [T in keyof Components]: { type: T; props: SldsProps<T>; children: string[]; slots?: Record<string, string[]> }
}[keyof Components]

/** One element that failed validation. */
export interface SpecError {
  /** The element's key in `spec.elements`. */
  key: string
  type: string
  /** Readable problems, like `highlights.0.value: Invalid input: expected string, received undefined`. */
  issues: string[]
}

/** Checks the spec structure and every element's props against the catalog. `ok` is true when there are no errors. */
export function validateSpec(spec: Spec): { ok: boolean; errors: SpecError[] } {
  const errors: SpecError[] = []
  const structure = catalog.validate(spec)
  if (!structure.success) {
    const issues = (structure as { error?: { issues?: { path: PropertyKey[]; message: string }[] } }).error?.issues ?? []
    errors.push({ key: '', type: 'Spec', issues: issues.length ? issues.map((i) => `${i.path.join('.')}: ${i.message}`) : ['invalid spec structure'] })
  }
  const components = catalog.data.components as Record<string, { props: z.ZodType }>
  for (const [key, el] of Object.entries(spec.elements ?? {})) {
    const c = components[el.type]
    if (!c) { errors.push({ key, type: el.type, issues: [`unknown component type "${el.type}"`] }); continue }
    const r = c.props.safeParse(el.props)
    if (!r.success) errors.push({ key, type: el.type, issues: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) })
  }
  return { ok: errors.length === 0, errors }
}
