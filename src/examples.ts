// Examples of every catalog component: hand-written json-render specs with made-up data. The demo shows them on the
// SLDS canvas. `prompt` is a sample sentence to ask a model for it by voice (if an agent builds it); `generators` says
// which generator builds it in the original prototype ('llm' = a language model, 'rules' = fixed rules).
import type { Spec } from '@json-render/core'
import { ICONS } from './catalog'

/** Which generator builds an example in the original prototype: a language model or fixed rules. */
export type Generator = 'llm' | 'rules'

/** One variant of an example: a name and a ready-to-render spec. */
export interface Variant { name: string; spec: Spec }

/** One entry of the example gallery. */
export interface ExampleEntry {
  id: string
  name: string
  group: 'Screens' | 'Pieces' | 'Variants' | 'Patterns'
  /** The SLDS blueprint it's based on. */
  slds: string
  /** How it's built in Salesforce (from the wireframe kit notes): std = standard, cfg = configuration, cus = custom (LWC). */
  build?: { level: 'std' | 'cfg' | 'cus'; how: string }
  description: string
  /** A sample sentence to ask for it by voice. Null if you don't ask for it: it shows up on its own. */
  prompt: string | null
  generators: Generator[]
  variants: Variant[]
  note?: string
}

type El = { type: string; props: Record<string, unknown>; children: string[]; slots?: Record<string, string[]> }
const el = (type: string, props: Record<string, unknown>, children: string[] = [], slots?: Record<string, string[]>): El =>
  ({ type, props, children, ...(slots ? { slots } : {}) })
const spec = (root: string, elements: Record<string, El>): Spec => ({ root, elements } as unknown as Spec)
const single = (e: El): Spec => spec('x', { x: e })

const SAID = 'You said at 0:04: “We need to build the account layout in two columns, with first name, last name and phone.”'
const field = (label: string, type: string, value: string | null, extra: Record<string, unknown> = {}) =>
  ({ label, type, value, options: null, required: null, helpText: null, source: null, ...extra })

const accountFields = [
  field('First Name', 'text', 'Lucía', { source: SAID }),
  field('Last Name', 'text', 'Ferreyra', { source: SAID }),
  field('Phone', 'phone', '+1 (415) 555-0123', { source: SAID }),
  field('Email', 'email', 'lucia.ferreyra@andessupply.example'),
  field('Account Type', 'picklist', 'Distributor', { options: ['Customer', 'Prospect', 'Distributor'], helpText: 'Values: Customer · Prospect · Distributor (you said them)', source: 'You said at 0:19: “The account type can be customer, prospect or distributor.”' }),
  field('Industry', 'picklist', 'Retail', { options: ['Retail', 'Services', 'Manufacturing'] }),
]
const detail = (columns: number) => el('RecordDetail', { columns, sections: [{ title: 'Account Information', fields: accountFields }] })

const header = el('RecordHeader', {
  object: 'Account', title: 'Andes Supply Co.', icon: 'account', actions: ['Edit', 'New Contact', 'New Opportunity'],
  highlights: [{ label: 'Account Type', value: 'Distributor' }, { label: 'Phone', value: '+1 (415) 555-0123' }, { label: 'Owner', value: 'Martina Rojas' }],
})
const path = el('Path', { stages: ['Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Closed Won', 'Closed Lost'], current: 'Proposal', pendingNote: null })
const contacts = el('RelatedList', {
  title: 'Contacts', icon: 'contact', columns: ['Name', 'Title', 'Phone'],
  rows: [['Ana Ruiz', 'Purchasing', '+1 (415) 555-0101'], ['Jorge Paredes', 'General Manager', '+1 (415) 555-0102']], source: null,
})
const opportunities = el('RelatedList', {
  title: 'Opportunities', icon: 'opportunity', columns: ['Name', 'Stage', 'Amount'],
  rows: [['2027 Renewal', 'Proposal', '$12,400,000'], ['North Expansion', 'Qualification', '$3,900,000']], source: null,
})
const toConfirm = el('Card', {
  title: 'To be confirmed (2)', icon: 'task', tone: 'warning', source: null,
  text: null,
  items: [
    { text: 'Who can change the account type.', detail: 'Follow-up question: “Can only the manager change it, or the sales rep too?”', knownBy: 'The sales manager' },
    { text: 'Whether a phone number is required to create an account.', detail: null, knownBy: null },
  ],
})
/** Related lists in the sidebar or left column: tiles, like in Lightning. */
const compact = (e: El): El => ({ ...e, props: { ...e.props, compact: true } })
const setup = el('Card', {
  title: 'Business Hours', icon: 'business_hours', tone: 'info', source: 'You said at 2:10: “We’re open Monday to Friday, 9 to 6.”',
  text: 'Monday to Friday, 9:00 AM to 6:00 PM (Eastern Time).\nIn Salesforce: Business Hours',
})

/** The record page as the generator builds it: header and path on top, and the page columns below. */
function recordPage(columns = 2): Spec {
  const screen = { title: 'Account · record page', type: 'record', object: 'Account', icon: 'account', source: null, columns }
  const narrow = columns >= 2
  const base = { hdr: header, path, det: detail(2), rel: el('Column', {}, ['c', 'o']), c: narrow ? compact(contacts) : contacts, o: narrow ? compact(opportunities) : opportunities, conf: toConfirm }
  if (columns === 1) return spec('p', { ...base,
    p: el('Screen', screen, ['tabs'], { header: ['hdr', 'path'], sidebar: ['conf'] }), tabs: el('Tabs', { tabs: ['Details', 'Related'] }, ['det', 'rel']) })
  if (columns === 3) return spec('p', { ...base,
    p: el('Screen', screen, ['tabs'], { header: ['hdr', 'path'], left: ['rel'], sidebar: ['conf'] }), tabs: el('Tabs', { tabs: ['Details'] }, ['det']) })
  return spec('p', { ...base,
    p: el('Screen', screen, ['tabs'], { header: ['hdr', 'path'], sidebar: ['conf', 'rt'] }), tabs: el('Tabs', { tabs: ['Details'] }, ['det']),
    rt: el('Tabs', { tabs: ['Related'] }, ['rel']) })
}

const listView = el('ListView', {
  object: 'Opportunities', icon: 'opportunity', viewName: 'My Open Opportunities', views: ['My Open Opportunities', 'All', 'Closing This Month'],
  columns: [{ label: 'Name', type: 'text' }, { label: 'Account', type: 'lookup' }, { label: 'Stage', type: 'status' }, { label: 'Amount', type: 'currency' }, { label: 'Close Date', type: 'date' }],
  rows: [
    ['2027 Renewal', 'Andes Supply Co.', 'Proposal', '$12,400,000', '1/15/2027'],
    ['North Expansion', 'Andes Supply Co.', 'Qualification', '$3,900,000', '2/28/2027'],
    ['Chicago Pilot', 'Bolt & Nut Hardware', 'Negotiation', '$7,250,000', '12/20/2026'],
    ['50-User Licenses', 'Pampa Logistics LLC', 'Prospecting', '$18,000,000', '3/31/2027'],
  ],
})

const dictionary = el('ListView', {
  object: 'Data dictionary', icon: 'custom', viewName: 'Solution fields', views: null,
  columns: ['Object', 'Field', 'API', 'Type', 'Values', 'Standard or custom', 'Source', 'Note'].map((label) => ({ label, type: 'text' })),
  rows: [
    ['Account', 'First Name', 'Account.FirstName', 'Text(40)', '—', 'Standard', 'Said at 0:04', '—'],
    ['Account', 'Account Type', 'Account.Type', 'Picklist', 'Customer · Prospect · Distributor', 'Standard', 'Said at 0:19', '—'],
    ['Account', 'Industry', 'Account.Industry', 'Picklist', 'Retail · Services · Manufacturing', 'Standard', 'Proposed', 'Confirm the values with the client'],
  ],
})

const ALL_FIELD_TYPES = [
  field('Text', 'text', 'Andes Supply'),
  field('Text Area', 'textArea', 'Customer since 2019. Buys seasonally.'),
  field('Picklist', 'picklist', 'Distributor', { options: ['Customer', 'Prospect', 'Distributor'] }),
  field('Date', 'date', '1/15/2027'),
  field('Date/Time', 'dateTime', '1/15/2027 10:30 AM'),
  field('Lookup', 'lookup', 'Martina Rojas'),
  field('Currency', 'currency', '$12,400,000'),
  field('Number', 'number', '48'),
  field('Checkbox', 'checkbox', 'true'),
  field('Phone', 'phone', '+1 (415) 555-0123'),
  field('Email', 'email', 'contact@andessupply.example'),
  field('Status', 'status', 'Active', { options: ['New', 'Active', 'Inactive'] }),
]

// Patterns that come up again and again in real Salesforce projects (KPI boards, 360 summaries, milestone timelines,
// stage guidance, missing fields, create and data-load wizards, Kanban). Recreated here with SLDS blueprints and
// made-up data; no real client data.
const metrics = el('Metrics', {
  title: null,
  metrics: [
    { label: 'Sales This Year', value: '$48.2M', detail: '+12% vs. 2025', tone: 'success' },
    { label: 'Open Opportunities', value: '7', detail: '$21.6M in play', tone: null },
    { label: 'Open Cases', value: '3', detail: '1 due today', tone: 'warning' },
    { label: 'Last Visit', value: '18 days', detail: 'Lucía Ferreyra, Nov 15', tone: null },
  ],
})
const teamBoard = el('Metrics', {
  title: 'My team this month',
  metrics: [
    { label: 'New Leads', value: '126', detail: '41 not contacted', tone: null },
    { label: 'Conversion Rate', value: '18%', detail: 'target 20%', tone: 'warning' },
    { label: 'Won', value: '$9.8M', detail: '14 opportunities', tone: 'success' },
    { label: 'Overdue', value: '5', detail: 'follow-up tasks', tone: 'error' },
  ],
})
const timeline = el('ActivityTimeline', {
  title: 'Activity',
  events: [
    { type: 'task', title: 'Send revised proposal', date: 'Today', detail: 'Assigned to Martina Rojas · due today' },
    { type: 'call', title: 'Call with Ana Ruiz (Purchasing)', date: 'Yesterday', detail: 'Asks for 30-day payment terms.' },
    { type: 'email', title: '2027 Renewal quote', date: 'Nov 28', detail: 'Sent to ana.ruiz@andessupply.example' },
    { type: 'event', title: 'Visit to the Riverside plant', date: 'Nov 15', detail: 'Lucía Ferreyra and Jorge Paredes' },
    { type: 'note', title: 'Switched freight carrier', date: 'Nov 2', detail: null },
  ],
})
const onboarding = (current: string, sections: unknown[]) => el('Wizard', {
  title: 'New customer onboarding', steps: ['Company details', 'Contact', 'Billing details', 'Documents', 'Review'], current, submitLabel: 'Submit for Approval', sections,
})
const guidance = el('StageGuidance', {
  stage: 'Proposal',
  fields: [
    field('Amount', 'currency', '$12,400,000', { required: true }),
    field('Close Date', 'date', '1/15/2027', { required: true }),
    field('Main Competitor', 'picklist', 'Pampa Logistics', { options: ['Pampa Logistics', 'Other', 'None'] }),
    field('Decision Maker', 'lookup', 'Jorge Paredes'),
  ],
  guidance: '• Confirm the amount with Purchasing before sending the proposal.\n• Attach the quote signed by the manager.\n• If the customer asks for more than 30-day terms, loop in Finance.',
})
const missing = el('MissingFields', {
  title: 'Before submitting for approval', completed: 9, total: 12,
  missing: ['Bank account certificate', 'Payment terms', 'Treasury contact'],
})
const kanban = el('Kanban', {
  object: 'Opportunities', icon: 'opportunity', groupBy: 'Stage',
  columns: [
    { title: 'Qualification', total: '$3.9M', cards: [{ title: 'North Expansion', lines: ['Andes Supply Co.', '$3,900,000 · 2/28/2027'] }] },
    { title: 'Proposal', total: '$12.4M', cards: [{ title: '2027 Renewal', lines: ['Andes Supply Co.', '$12,400,000 · 1/15/2027'] }] },
    { title: 'Negotiation', total: '$25.3M', cards: [
      { title: 'Chicago Pilot', lines: ['Bolt & Nut Hardware', '$7,250,000 · 12/20/2026'] },
      { title: '50-User Licenses', lines: ['Pampa Logistics LLC', '$18,000,000 · 3/31/2027'] },
    ] },
    { title: 'Closed Won', total: '$5.1M', cards: [{ title: 'Annual Support', lines: ['Bolt & Nut Hardware', '$5,100,000 · 11/30/2026'] }] },
  ],
})
const summary = el('RecordSummary', {
  title: 'Account summary',
  summary: 'Andes Supply has been a customer since 2019 and buys seasonally. It grew 12% this year and has two open opportunities worth $16.3M. Purchasing asked for longer payment terms on the last call.',
  keyPoints: ['The 2027 Renewal is in Proposal and closes Jan 15.', 'A late-delivery case is due today.', 'Nobody has visited in 18 days.'],
  basedOn: 'the opportunities, cases and activity of the last 90 days',
})
const agent = el('AgentPanel', {
  title: 'Agentforce',
  messages: [
    { from: 'user', text: 'What did we promise on the last call?' },
    { from: 'agent', text: 'On Nov 28, Laura Gómez promised to send the proposal with 60-day terms before Friday.' },
    { from: 'user', text: 'Does it have open cases?' },
    { from: 'agent', text: 'One: “Late delivery in Denver”, high priority, due today.' },
  ],
  suggestions: ['Summarize the account', 'Which opportunities close this month?'],
})
const pageWith = (top: string[], sidebar: string[], extra: Record<string, El>): Spec => spec('p', {
  p: el('Screen', { title: 'Account · record page', type: 'record', object: 'Account', icon: 'account', source: null, columns: 2 }, ['tabs'], { header: ['hdr', ...top], sidebar: [...sidebar, 'rt'] }),
  hdr: header, tabs: el('Tabs', { tabs: ['Details'] }, ['det']), rt: el('Tabs', { tabs: ['Related'] }, ['rel']),
  det: detail(2), rel: el('Column', {}, ['c', 'o']), c: contacts, o: opportunities, ...extra,
})

const PATTERNS: ExampleEntry[] = [
  {
    id: 'account-360', name: 'Account 360', group: 'Patterns', slds: 'Record Home + Card + Activity Timeline',
    build: { level: 'cus', how: '3-region Lightning page; the metrics and the summary are LWCs (or Prompt Builder for the summary)' },
    description: 'The record page that comes up most: metrics on top, the detail in tabs and, on the right, the AI-written summary and the activity timeline.',
    prompt: 'The account page with the customer’s numbers on top, an AI summary on the side and all the activity.', generators: ['llm'],
    variants: [{ name: 'Account', spec: pageWith(['kpi'], ['sum', 'tml'], { kpi: metrics, sum: summary, tml: timeline }) }],
  },
  {
    id: 'metrics', name: 'Metrics (KPIs)', group: 'Patterns', slds: 'Card + Grid (no blueprint of its own)',
    build: { level: 'cus', how: 'LWC with Apex or, if reports are enough, report components on a home page' },
    description: 'Big numbers with a line of context. On top of an account (sales, cases, last visit) or as a team board on the home page. The generator puts them on top of the record page, under the header.',
    prompt: 'On top of the account I want to see open cases, overdue SLAs and the amount won.', generators: ['llm'],
    variants: [{ name: 'Account', spec: single(metrics) }, { name: 'Team board', spec: single(teamBoard) }],
  },
  {
    id: 'timeline', name: 'Activity timeline', group: 'Patterns', slds: 'Activity Timeline',
    build: { level: 'std', how: 'Standard "Activity" component; a timeline of custom milestones is an LWC' },
    description: 'The record’s tasks, calls, emails, events and notes, newest first.',
    prompt: 'On the account I want to see the activity: calls, emails and tasks.', generators: ['llm'], variants: [{ name: 'Account', spec: single(timeline) }],
  },
  {
    id: 'stage-guidance', name: 'Stage guidance', group: 'Patterns', slds: 'Path (coaching)',
    build: { level: 'cfg', how: 'Path Settings: key fields and guidance per stage' },
    description: 'Under the path: the current stage’s key fields and tips to move to the next one. Shows up on its own on the record page when there are stages.',
    prompt: 'The opportunity goes through prospecting, qualification, proposal, negotiation and closed.', generators: ['llm', 'rules'],
    variants: [{ name: 'Proposal', spec: spec('g', { g: el('Column', {}, ['path', 'gd']), path, gd: guidance }) }],
  },
  {
    id: 'missing-fields', name: 'Still missing', group: 'Patterns', slds: 'Progress Bar + Scoped Notification',
    build: { level: 'cus', how: 'LWC that reads the stage’s required fields (a validation rule only warns on save)' },
    description: 'How much is left before moving to the next stage or submitting for approval, with the list of what’s missing. Avoids the error on save. The generator puts it under the path.',
    prompt: 'The sales rep should see what’s missing to move to negotiation: the amount and the close date.', generators: ['llm'], variants: [{ name: 'Before approval', spec: single(missing) }],
  },
  {
    id: 'wizard', name: 'Step-by-step wizard', group: 'Patterns', slds: 'Progress Indicator + Form',
    build: { level: 'cfg', how: 'Screen Flow with a progress indicator; with file uploads or complex logic, an LWC' },
    description: 'A long create or data-load process split into steps, with progress on top and Previous / Next at the bottom. The generator builds it as a separate screen.',
    prompt: 'A wizard to onboard a customer: first the company, then the contact and finally billing.', generators: ['llm'],
    variants: [
      { name: 'Step 1', spec: single(onboarding('Company details', [{ title: 'Company details', fields: [
        field('Legal Name', 'text', 'Andes Supply Co.', { required: true }), field('Tax ID', 'text', '12-3456789', { required: true }),
        field('Entity Type', 'picklist', null, { options: ['Company', 'Individual'], required: true }), field('Industry', 'picklist', null, { options: ['Retail', 'Services', 'Manufacturing'] }),
      ] }])) },
      { name: 'Step 3', spec: single(onboarding('Billing details', [{ title: 'Billing details', fields: [
        field('Payment Terms', 'picklist', null, { options: ['Cash', 'Net 30', 'Net 60'], required: true }), field('Billing Email', 'email', 'invoices@andessupply.example', { required: true }),
        field('Treasury Contact', 'lookup', null), field('Notes', 'textArea', null),
      ] }])) },
    ],
  },
  {
    id: 'kanban', name: 'Kanban', group: 'Patterns', slds: 'Object Home + Tile',
    build: { level: 'std', how: 'Kanban view of a list view, grouped by a picklist' },
    description: 'One column per stage or status, with each column’s total and the record cards.',
    prompt: 'Opportunities on a Kanban board by stage.', generators: ['llm'], variants: [{ name: 'Opportunities', spec: single(kanban) }],
  },
  {
    id: 'ai-summary', name: 'AI summary', group: 'Patterns', slds: 'Card',
    build: { level: 'cfg', how: 'Prompt Builder (field or record template) on the page; with data from several sources, an LWC' },
    description: 'A paragraph that summarizes the record and its key points, always saying what it’s based on and reminding you to review it.',
    prompt: 'On top of the case, an Agentforce summary of where it stands.', generators: ['llm'], variants: [{ name: 'Account', spec: single(summary) }],
  },
  {
    id: 'agent-panel', name: 'Agent panel', group: 'Patterns', slds: 'Chat + Card',
    build: { level: 'cfg', how: 'Agentforce (employee copilot) on the record page, with topics and actions that read the record' },
    description: 'A side panel to chat with an Agentforce agent about the record: suggested questions and answers with the data.',
    prompt: 'Next to the account, an assistant to ask what we promised and whether it has open cases.', generators: ['llm'], variants: [{ name: 'Account', spec: single(agent) }],
  },
]

/**
 * The example gallery: one entry per component, pattern or variant (24 entries), with ready-to-render specs. Entries
 * that show a single piece use a bare root (that element alone, no `App` or `Screen` around it).
 */
export const EXAMPLES: ExampleEntry[] = [
  {
    id: 'record-page', name: 'Record page', group: 'Screens', slds: 'Record Home (page header, path, tabs, cards)',
    description: 'An object’s full Lightning page, in two columns unless you say otherwise: on top the header and, if it has stages, the path with the stage guidance; below, the detail on the left and, on the right, what’s left to confirm and Related.',
    prompt: 'We need to build the account layout in two columns, with first name, last name and phone, and all the related information.',
    generators: ['llm', 'rules'], variants: [{ name: 'Account', spec: recordPage() }],
  },
  {
    id: 'list-view', name: 'List view', group: 'Screens', slds: 'Object Home + Data Table',
    description: 'An object’s list view with its view selector and a table. Status columns show as badges.',
    prompt: 'I need to see the list of open opportunities with the account, stage, amount and close date.',
    generators: ['llm', 'rules'], variants: [{ name: 'Opportunities', spec: spec('p', { p: el('Screen', { title: 'Opportunities · list', type: 'list', object: 'Opportunity', icon: 'opportunity', source: null }, ['v']), v: listView }) }],
  },
  {
    id: 'app', name: 'App with tabs', group: 'Screens', slds: 'Context Bar',
    description: 'The Lightning app bar with one tab per screen. The app name comes from the first thing you say and doesn’t change afterwards.',
    prompt: 'It’s a sales app: accounts, contacts and opportunities.',
    generators: ['llm', 'rules'],
    variants: [{ name: 'Sales', spec: spec('a', {
      a: el('App', { name: 'Sales', client: null }, ['p1', 'p2']),
      p1: el('Screen', { title: 'Account', type: 'record', object: 'Account', icon: 'account', source: null }, ['h1']), h1: header,
      p2: el('Screen', { title: 'Opportunities', type: 'list', object: 'Opportunity', icon: 'opportunity', source: null }, ['v']), v: listView,
    }) }],
  },
  {
    id: 'data-dictionary', name: 'Data dictionary', group: 'Screens', slds: 'Data Table',
    description: 'For the technical team: object, API name, Salesforce type, values and whether each field was said or proposed. Hidden in the client-facing view.',
    prompt: null, note: 'Shows up on its own, at the end, as soon as there is a record page with fields.',
    generators: ['llm', 'rules'], variants: [{ name: 'Fields', spec: single(dictionary) }],
  },
  {
    id: 'record-header', name: 'Record header', group: 'Pieces', slds: 'Page Header (record home)',
    description: 'The object’s icon and name, the sample record, up to 5 highlighted fields and the action buttons.',
    prompt: 'In the header I want to see the account type and the phone, with the Edit and New Contact buttons.',
    generators: ['llm', 'rules'], variants: [{ name: 'Account', spec: single(header) }],
  },
  {
    id: 'path', name: 'Stage path', group: 'Pieces', slds: 'Path',
    description: 'The stages the record goes through, with the current one marked. The closing stages go last.',
    prompt: 'The opportunity goes through prospecting, qualification, proposal and negotiation, and closes won or lost.',
    generators: ['llm', 'rules'],
    variants: [
      { name: 'Confirmed', spec: single(path) },
      { name: 'With a pending note', spec: single(el('Path', { ...path.props, pendingNote: 'Still to confirm whether there is an approval stage before the proposal.' })) },
    ],
  },
  {
    id: 'record-detail', name: 'Detail with fields', group: 'Pieces', slds: 'Record Detail (form, read-only)',
    description: 'The fields in sections. The speech bubble marks what you said (hover to see the quote) and “proposed” marks what we suggested.',
    prompt: 'It needs first name, last name, phone and email.',
    generators: ['llm', 'rules'], variants: [{ name: 'Account', spec: single(detail(2)) }],
  },
  {
    id: 'related-list', name: 'Related list', group: 'Pieces', slds: 'Card + Data Table (related list)',
    description: 'Related records in a card, with sample columns and rows. They go in the Related tab. In the sidebar column (2- or 3-column pages) each record is a tile, like in Lightning, because a table gets cut off there.',
    prompt: 'On the account I want to see its contacts with their title and phone.',
    generators: ['llm', 'rules'],
    variants: [{ name: 'Contacts', spec: single(contacts) }, { name: 'Opportunities', spec: single(opportunities) }, { name: 'In the sidebar (tiles)', spec: single(compact(contacts)) }],
  },
  {
    id: 'tabs', name: 'Tabs', group: 'Pieces', slds: 'Tabs (default)',
    description: 'Details and Related. The Related tab shows up when there is at least one related list.',
    prompt: null, note: 'They show up on their own on the record page.',
    generators: ['llm', 'rules'], variants: [{ name: 'Details and Related', spec: spec('t', { t: el('Tabs', { tabs: ['Details', 'Related'] }, ['d', 'r']), d: detail(2), r: el('Column', {}, ['c']), c: contacts }) }],
  },
  {
    id: 'card', name: 'Card', group: 'Pieces', slds: 'Card + Scoped Notification',
    description: 'With tone warning it gathers what’s left to confirm, one per line: what’s missing, what to ask again and who knows. Without a tone it’s a sidebar card with specific information (SLA traffic light, prospect notes). With tone info, in the rules-based generator, it’s what gets configured in Setup.',
    prompt: 'I have to check that with the sales manager. And next to the case, a card with the SLA traffic light.',
    generators: ['llm', 'rules'],
    variants: [{ name: 'To be confirmed', spec: single(toConfirm) }, { name: 'Setup (rules only)', spec: single(setup) }],
  },
  {
    id: 'columns', name: 'Columns: 1, 2 or 3', group: 'Variants', slds: 'Grid (Lightning page templates)',
    description: 'The page columns, like the Lightning templates. With 2 (if you don’t say anything) the detail goes on the left and the column with what’s pending and Related on the right. With 3, the related lists move to the left. The detail fields stay in 2 columns unless you say “the fields in one column”.',
    prompt: 'The account layout in two columns.',
    generators: ['llm'],
    variants: [1, 2, 3].map((n) => ({ name: `${n} ${n === 1 ? 'column' : 'columns'}`, spec: recordPage(n) })),
  },
  {
    id: 'field-types', name: 'Field types', group: 'Variants', slds: 'Form Element',
    description: 'The 12 types you can ask for. In the detail they show read-only; in the create form, as inputs.',
    prompt: 'Add the start date, the annual amount in dollars and an active-customer checkbox.',
    generators: ['llm', 'rules'],
    variants: [
      { name: 'Read-only', spec: single(el('RecordDetail', { columns: 3, sections: [{ title: 'The 12 types', fields: ALL_FIELD_TYPES }] })) },
      { name: 'Input', spec: single(el('CreateForm', { object: 'Account', title: 'New Account', submitLabel: 'Save', sections: [{ title: 'The 12 types', fields: ALL_FIELD_TYPES.map((f) => ({ ...f, required: f.type === 'text' })) }] })) },
    ],
  },
  {
    id: 'create-form', name: 'Create form', group: 'Pieces', slds: 'Modal + Form',
    description: 'The “New Account” modal with the fields to fill in. The red asterisk marks the required ones.',
    prompt: 'Creating a new candidate, with first name, last name and email required.',
    generators: ['llm'],
    variants: [{ name: 'New Account', spec: single(el('CreateForm', { object: 'Account', title: 'New Account', submitLabel: 'Save', sections: [{ title: 'Account Information', fields: accountFields.slice(0, 5).map((f, i) => ({ ...f, source: null, required: i < 2 })) }] })) }],
  },
  {
    id: 'badge', name: 'Badge', group: 'Pieces', slds: 'Badge',
    description: 'A short status with a color. In a list view, status columns already show like this.',
    prompt: null, note: 'No generator builds it as a standalone piece yet; it does show up in lists.',
    generators: [],
    variants: [{ name: 'Tones', spec: spec('t', {
      t: el('Card', { title: 'Statuses', icon: 'custom', text: null, tone: null, source: null }, ['b1', 'b2', 'b3', 'b4', 'b5']),
      b1: el('Badge', { label: 'Active', tone: 'success' }), b2: el('Badge', { label: 'Expiring', tone: 'warning' }),
      b3: el('Badge', { label: 'Expired', tone: 'error' }), b4: el('Badge', { label: 'WhatsApp', tone: 'info' }), b5: el('Badge', { label: 'Draft', tone: 'neutral' }),
    }) }],
  },
  ...PATTERNS,
  {
    id: 'icons', name: `Icons (${ICONS.length})`, group: 'Variants', slds: 'Icons (standard)',
    description: 'The standard icons the catalog accepts (`ICONS`). The generator picks the right one for each object; if none fits, it uses “custom”.',
    prompt: null, note: 'No need to name them: they are picked automatically for each object.',
    generators: ['llm'], variants: [],
  },
]
