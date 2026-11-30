import type { Operacion } from '../sesion/permisos'

export interface Seccion {
  titulo: string
  ruta: string
  grupo: string | null
  /** Operación que hace falta para ver la entrada en el menú (la API la vuelve a comprobar). */
  operacion?: Operacion
}

// Fuente única del menú lateral y del título de la barra superior.
export const SECCIONES: Seccion[] = [
  { titulo: 'Inicio', ruta: '/', grupo: null },
  { titulo: 'Perfil', ruta: '/perfil', grupo: 'Mi cuenta' },
]

/** La sección de una ruta: la de prefijo más largo (`/ordenes/12` → Órdenes de compra). */
export function seccionDeRuta(ruta: string): Seccion | undefined {
  const coincide = (s: Seccion) => (s.ruta === '/' ? ruta === '/' : ruta === s.ruta || ruta.startsWith(`${s.ruta}/`))
  return SECCIONES.filter(coincide).sort((a, b) => b.ruta.length - a.ruta.length)[0]
}
