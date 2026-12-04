import { describe, expect, it } from 'vitest'
import { Cortador } from './parcial'

const respuesta = JSON.stringify({
  app: 'Ventas',
  pantallas: [{ id: 'cuenta', objeto: 'Cuenta', columnas_lista: ['Nombre', 'Teléfono'] }, { id: 'caso', objeto: 'Caso {raro} "con" comillas' }],
  campos: [{ pantalla: 'cuenta', etiqueta: 'Nombre ]}' }],
  pendientes: ['¿Qué pasa con [los leads]?'],
}, null, 1)

describe('Cortador de JSON parcial', () => {
  it('pedazo a pedazo, cada salida es JSON válido y crece hasta la respuesta entera', () => {
    for (const tam of [1, 3, 7, 40]) {
      const c = new Cortador()
      const salidas: any[] = []
      for (let i = 0; i < respuesta.length; i += tam) {
        const p = c.agregar(respuesta.slice(i, i + tam))
        if (p) salidas.push(JSON.parse(p))
      }
      expect(salidas.length).toBeGreaterThan(3)
      // la primera pantalla llega entera antes que la segunda, y nunca a medias
      const primera = salidas.find((s) => s.pantallas?.length)
      expect(primera.pantallas).toEqual([{ id: 'cuenta', objeto: 'Cuenta', columnas_lista: ['Nombre', 'Teléfono'] }])
      expect(salidas.at(-1)).toEqual(JSON.parse(respuesta))
    }
  })

  it('sin ningún ítem cerrado no devuelve nada, y no repite el mismo corte', () => {
    const c = new Cortador()
    expect(c.agregar('{"pantallas": [{"id": "cue')).toBeNull()
    expect(c.agregar('nta"}')).toBe('{"pantallas": [{"id": "cuenta"}]}')
    expect(c.agregar(', {"id"')).toBeNull()
  })
})
