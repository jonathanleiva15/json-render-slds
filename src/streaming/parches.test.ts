import { describe, expect, it } from 'vitest'
import { applySpecPatch, type Spec } from '@json-render/core'
import { parchesEntre, respuestaEnVivo } from './parches'

const a = { root: 'app', state: { n: 1 }, elements: { app: { type: 'Aplicacion', props: {}, children: ['p'] }, p: { type: 'Pantalla', props: { titulo: 'Cuenta' }, children: [] } } } as unknown as Spec
const b = { root: 'app', state: { n: 2 }, elements: { app: { type: 'Aplicacion', props: {}, children: ['p'] }, p: { type: 'Pantalla', props: { titulo: 'Cuenta' }, children: ['c'] }, c: { type: 'Insignia', props: { etiqueta: 'Nueva' }, children: [] } } } as unknown as Spec

const aplicar = (s: any, ps: any[]) => ps.reduce((x, p) => applySpecPatch(x, p), structuredClone(s))

describe('parchesEntre', () => {
  it('lleva de un spec al otro: el state primero y después el árbol', () => {
    const ps = parchesEntre(a, b)
    expect(ps[0].path.startsWith('/state')).toBe(true)
    expect(aplicar(a, ps)).toEqual(b)
    expect(aplicar(b, parchesEntre(b, a))).toEqual(a)
  })
})

describe('respuestaEnVivo', () => {
  it('cada paso sale en un solo pedazo y el error deshace lo armado', async () => {
    const r = respuestaEnVivo(null)
    r.emitir(a); r.emitir(b); void r.fallar(new Error('se cortó'))
    const lector = r.response.body!.getReader()
    const pedazos: string[] = []
    await expect((async () => { for (;;) { const { done, value } = await lector.read(); if (done) break; pedazos.push(new TextDecoder().decode(value)) } })()).rejects.toThrow('se cortó')
    expect(pedazos.length).toBe(3) // a, b y la vuelta atrás
    const final = pedazos.join('').trim().split('\n').map((l) => JSON.parse(l)).reduce((x, p) => applySpecPatch(x, p), { root: '', elements: {} } as any)
    expect(Object.keys(final.elements)).toEqual([])
  })
})
