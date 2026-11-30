import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Cargando } from '../componentes/Cargando'
import { SinAcceso } from '../componentes/SinAcceso'
import { useSesion } from './contexto'
import { puede, type Operacion } from './permisos'

interface Props {
  children: ReactNode
  /** Si se indica, la ruta solo se muestra a quien puede ejecutar esa operación. */
  operacion?: Operacion
}

export function RutaProtegida({ children, operacion }: Props) {
  const { usuario, comprobando } = useSesion()
  const ubicacion = useLocation()

  if (comprobando) return <Cargando texto="Comprobando la sesión…" />
  if (!usuario) return <Navigate to="/iniciar-sesion" replace state={{ desde: ubicacion.pathname }} />
  if (operacion && !puede(usuario, operacion)) return <SinAcceso />

  return <>{children}</>
}
