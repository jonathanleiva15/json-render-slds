import { describe, expect, it } from 'vitest'
import { applySpecPatch, type Spec } from '@json-render/core'
import { diffPatches, liveResponse } from './patches'

const a = { root: 'app', state: { n: 1 }, elements: { app: { type: 'App', props: {}, children: ['p'] }, p: { type: 'Screen', props: { title: 'Account' }, children: [] } } } as unknown as Spec
const b = { root: 'app', state: { n: 2 }, elements: { app: { type: 'App', props: {}, children: ['p'] }, p: { type: 'Screen', props: { title: 'Account' }, children: ['c'] }, c: { type: 'Badge', props: { label: 'New' }, children: [] } } } as unknown as Spec

const apply = (s: any, ps: any[]) => ps.reduce((x, p) => applySpecPatch(x, p), structuredClone(s))

describe('diffPatches', () => {
  it('takes one spec to the other: state first, then the tree', () => {
    const ps = diffPatches(a, b)
    expect(ps[0].path.startsWith('/state')).toBe(true)
    expect(apply(a, ps)).toEqual(b)
    expect(apply(b, diffPatches(b, a))).toEqual(a)
  })
})

describe('liveResponse', () => {
  it('each step goes out in a single chunk, and failing undoes what was built', async () => {
    const r = liveResponse(null)
    r.emit(a); r.emit(b); void r.fail(new Error('stream cut'))
    const reader = r.response.body!.getReader()
    const chunks: string[] = []
    await expect((async () => { for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(new TextDecoder().decode(value)) } })()).rejects.toThrow('stream cut')
    expect(chunks.length).toBe(3) // a, b and the rollback
    const final = chunks.join('').trim().split('\n').map((l) => JSON.parse(l)).reduce((x, p) => applySpecPatch(x, p), { root: '', elements: {} } as any)
    expect(Object.keys(final.elements)).toEqual([])
  })
})
