// Las piezas del lienzo se envuelven en un marco que sabe su clave en el spec (para resaltar la recién armada o la
// señalada). json-render no le pasa la clave al componente, así que viaja en `props.clave`.
import type { Spec } from '@json-render/core'

/** Los tipos que son el marco (la app, cada pantalla y sus columnas), no piezas: no se resaltan. */
export const SIN_MARCO = new Set(['Aplicacion', 'Pantalla', 'Columna'])

/** Copia del spec con `props.clave` en cada pieza. Llamalo al armar el spec, antes de mandarlo. */
export function conClaves(spec: Spec): Spec {
  const elements = Object.fromEntries(Object.entries(spec.elements).map(([k, e]) =>
    [k, SIN_MARCO.has(e.type) ? e : { ...e, props: { ...e.props, clave: k } }]))
  return { ...spec, elements } as Spec
}
