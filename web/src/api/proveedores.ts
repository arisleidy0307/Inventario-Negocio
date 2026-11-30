import { pedir } from './cliente'
import type { Proveedor } from './tipos'

export const listarProveedores = () => pedir<Proveedor[]>('/api/proveedores')

export const crearProveedor = (nombre: string, correo: string | null, telefono: string | null) =>
  pedir<Proveedor>('/api/proveedores', { metodo: 'POST', cuerpo: { nombre, correo, telefono } })
