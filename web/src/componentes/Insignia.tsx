import type { ReactNode } from 'react'
import estilos from './Insignia.module.css'

type Tono = 'neutro' | 'info' | 'exito' | 'aviso' | 'error'

// Un solo criterio de color para los estados de todo el sistema.
const TONO_POR_ESTADO: Record<string, Tono> = {
  // Órdenes de compra
  Borrador: 'neutro',
  Emitida: 'info',
  Recibida: 'exito',
  Cancelada: 'error',
  // Solicitudes de permiso
  Pendiente: 'aviso',
  Aprobada: 'info',
  Aplicada: 'exito',
  Rechazada: 'error',
  // Correos
  Enviado: 'exito',
  Fallido: 'error',
  // Usuarios
  Activo: 'exito',
  'Pendiente de activación': 'aviso',
  'Bloqueado temporalmente': 'aviso',
  Desactivado: 'error',
}

export function Insignia({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
  return <span className={`${estilos.insignia} ${estilos[tono]}`}>{children}</span>
}

export function InsigniaEstado({ estado }: { estado: string }) {
  return <Insignia tono={TONO_POR_ESTADO[estado] ?? 'neutro'}>{estado}</Insignia>
}
