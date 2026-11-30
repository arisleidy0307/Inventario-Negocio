import { pedir } from './cliente'
import type { Movimiento, Producto } from './tipos'

export const listarProductos = () => pedir<Producto[]>('/api/productos')

export const crearProducto = (codigo: string, nombre: string, precioCosto: number) =>
  pedir<Producto>('/api/productos', { metodo: 'POST', cuerpo: { codigo, nombre, precioCosto } })

export const listarMovimientos = (productoId: number) => pedir<Movimiento[]>(`/api/productos/${productoId}/movimientos`)
