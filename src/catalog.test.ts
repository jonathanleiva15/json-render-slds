import { describe, expect, it } from 'vitest'
import type { Spec } from '@json-render/core'
import { catalog, validateSpec, type SldsElement } from './catalog'
import { EXAMPLES } from './examples'
import { withKeys } from './keys'

describe('validateSpec', () => {
  it('accepts every example spec, also after withKeys', () => {
    for (const e of EXAMPLES) for (const v of e.variants) {
      expect(validateSpec(v.spec), `${e.id} / ${v.name}`).toEqual({ ok: true, errors: [] })
      expect(validateSpec(withKeys(v.spec)).ok, `${e.id} / ${v.name}`).toBe(true)
    }
  })

  it('accepts a hand-written spec without the optional props', () => {
    const elements: Record<string, SldsElement> = {
      app: { type: 'App', props: { name: 'Sales' }, children: ['s'] },
      s: { type: 'Screen', props: { title: 'Account', type: 'record', object: 'Account', icon: 'account' }, children: ['d'] },
      d: { type: 'RecordDetail', props: { sections: [{ title: 'Info', fields: [{ label: 'Name', type: 'text', value: 'Andes Supply Co.' }] }] }, children: [] },
    }
    expect(validateSpec({ root: 'app', elements })).toEqual({ ok: true, errors: [] })
  })

  it('reports wrong props, unknown types and a broken structure', () => {
    const spec = { root: 'b', elements: {
      b: { type: 'Badge', props: { label: 'Active', tone: 'green' }, children: [] },
      x: { type: 'Nope', props: {}, children: [] },
    } } as Spec
    const r = validateSpec(spec)
    expect(r.ok).toBe(false)
    const byElement = r.errors.filter((e) => e.key)
    expect(byElement.map((e) => [e.key, e.type])).toEqual([['b', 'Badge'], ['x', 'Nope']])
    expect(byElement[0].issues[0]).toMatch(/^tone:/)
    const noChildren = { root: 'b', elements: { b: { type: 'Badge', props: { label: 'A', tone: 'info' } } } } as Spec
    expect(validateSpec(noChildren).errors[0].type).toBe('Spec')
  })
})

describe('catalog', () => {
  it('builds a system prompt that names the components', () => {
    const prompt = catalog.prompt()
    for (const name of ['App', 'Screen', 'RecordHeader', 'AgentPanel']) expect(prompt).toContain(name)
  })
})
