import { describe, expect, it } from 'vitest'
import { JsonCutter } from './partial'

const answer = JSON.stringify({
  app: 'Sales',
  screens: [{ id: 'account', object: 'Account', list_columns: ['Name', 'Phone'] }, { id: 'case', object: 'Case {odd} "with" quotes' }],
  fields: [{ screen: 'account', label: 'Name ]}' }],
  openQuestions: ['What about [the leads]?'],
}, null, 1)

describe('JsonCutter', () => {
  it('chunk by chunk, every output is valid JSON and grows up to the full answer', () => {
    for (const size of [1, 3, 7, 40]) {
      const c = new JsonCutter()
      const outputs: any[] = []
      for (let i = 0; i < answer.length; i += size) {
        const p = c.push(answer.slice(i, i + size))
        if (p) outputs.push(JSON.parse(p))
      }
      expect(outputs.length).toBeGreaterThan(3)
      // the first screen arrives whole before the second one, and never half-done
      const first = outputs.find((s) => s.screens?.length)
      expect(first.screens).toEqual([{ id: 'account', object: 'Account', list_columns: ['Name', 'Phone'] }])
      expect(outputs.at(-1)).toEqual(JSON.parse(answer))
    }
  })

  it('returns nothing until an item closes, and never repeats the same cut', () => {
    const c = new JsonCutter()
    expect(c.push('{"screens": [{"id": "acc')).toBeNull()
    expect(c.push('ount"}')).toBe('{"screens": [{"id": "account"}]}')
    expect(c.push(', {"id"')).toBeNull()
  })
})
