import { pedir } from './cliente'
import type { Cotizacion, OrdenCompra } from './tipos'

const BASE = '/api/ordenes-compra'

export const listarOrdenes = () => pedir<OrdenCompra[]>(BASE)

export const obtenerOrden = (id: number) => pedir<OrdenCompra>(`${BASE}/${id}`)

export const crearOrden = (proveedorId: number) => pedir<OrdenCompra>(BASE, { metodo: 'POST', cuerpo: { proveedorId } })

export const agregarDetalle = (id: number, productoId: number, cantidad: number, costoUnitario: number) =>
  pedir<OrdenCompra>(`${BASE}/${id}/detalles`, { metodo: 'POST', cuerpo: { productoId, cantidad, costoUnitario } })

export const emitirOrden = (id: number) => pedir<OrdenCompra>(`${BASE}/${id}/emitir`, { metodo: 'POST' })

export const recibirOrden = (id: number) => pedir<OrdenCompra>(`${BASE}/${id}/recibir`, { metodo: 'POST' })

/** Siempre con cuerpo, aunque no haya motivo: la API espera el JSON. */
export const cancelarOrden = (id: number, motivo: string | null) =>
  pedir<OrdenCompra>(`${BASE}/${id}/cancelar`, { metodo: 'POST', cuerpo: motivo ? { motivo } : {} })

export const cotizarOrden = (id: number, moneda: string) =>
  pedir<Cotizacion>(`${BASE}/${id}/cotizacion?moneda=${encodeURIComponent(moneda)}`)
