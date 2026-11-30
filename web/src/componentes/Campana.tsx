import { useCallback, useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { EVENTO_BANDEJA, obtenerBandeja } from '../api/notificaciones'
import estilos from './Campana.module.css'

const CADA_MINUTO = 60_000

/** Número de notificaciones sin leer. Se actualiza al navegar, cada minuto y cuando la bandeja cambia. */
export function Campana() {
  const [noLeidas, setNoLeidas] = useState(0)
  const { pathname } = useLocation()

  const contar = useCallback(() => {
    obtenerBandeja(true)
      .then((bandeja) => setNoLeidas(bandeja.noLeidas))
      .catch(() => undefined) // Si falla, se queda el último número; no merece un error en la barra.
  }, [])

  // `pathname` está a propósito: cada navegación vuelve a contar.
  useEffect(() => {
    contar()
  }, [contar, pathname])

  useEffect(() => {
    const intervalo = setInterval(contar, CADA_MINUTO)
    window.addEventListener(EVENTO_BANDEJA, contar)
    return () => {
      clearInterval(intervalo)
      window.removeEventListener(EVENTO_BANDEJA, contar)
    }
  }, [contar])

  const etiqueta = noLeidas === 1 ? '1 notificación sin leer' : `${noLeidas} notificaciones sin leer`
  return (
    <Link to="/notificaciones" className={estilos.campana} aria-label={`Notificaciones: ${etiqueta}`} title={etiqueta}>
      <Bell size={18} aria-hidden="true" />
      {noLeidas > 0 && <span className={estilos.numero}>{noLeidas > 99 ? '99+' : noLeidas}</span>}
    </Link>
  )
}
