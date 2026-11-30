import { useState } from 'react'
import type { ErrorApi } from '../../api/cliente'
import { cancelarOrden, emitirOrden, recibirOrden } from '../../api/ordenes'
import type { OrdenCompra } from '../../api/tipos'
import { AreaTexto, Campo } from '../../componentes/Campo'
import { Confirmacion } from '../../componentes/Confirmacion'
import { formatearDinero, formatearNumero } from '../../utilidades/formato'
import { cambioAjeno, useEnvio } from '../../utilidades/useEnvio'
import type { AccionOrden } from './AccionesOrden'

interface Props {
  accion: AccionOrden
  orden: OrdenCompra
  onCerrar: () => void
  onHecha: (orden: OrdenCompra, mensaje: string) => void
  onCambioAjeno: (error: ErrorApi) => void
}

const EXITO: Record<AccionOrden, string> = {
  emitir: 'Orden emitida.',
  recibir: 'Mercancía recibida: el stock ya se actualizó.',
  cancelar: 'Orden cancelada.',
}

export function ConfirmarAccionOrden({ accion, orden, onCerrar, onHecha, onCambioAjeno }: Props) {
  const { enviando, intentar, error } = useEnvio()
  const [motivo, setMotivo] = useState('')
  const [motivoVacio, setMotivoVacio] = useState(false)
  // Desde Emitida, la API exige el motivo; desde Borrador es opcional.
  const motivoObligatorio = accion === 'cancelar' && orden.estado === 'Emitida'
  const unidades = orden.detalles.reduce((suma, d) => suma + d.cantidad, 0)

  async function confirmar() {
    if (motivoObligatorio && !motivo.trim()) {
      setMotivoVacio(true)
      return
    }
    const peticion = {
      emitir: () => emitirOrden(orden.id),
      recibir: () => recibirOrden(orden.id),
      cancelar: () => cancelarOrden(orden.id, motivo.trim() || null),
    }[accion]
    const resultado = await intentar(peticion)
    if (resultado.ok) onHecha(resultado.valor, EXITO[accion])
    else if (cambioAjeno(resultado.error)) onCambioAjeno(resultado.error)
  }

  const comun = { onConfirmar: confirmar, onCancelar: onCerrar, enviando, error: error?.message }

  if (accion === 'emitir') {
    return (
      <Confirmacion titulo={`Emitir la orden ${orden.id}`} textoConfirmar="Emitir orden" {...comun}>
        <p>
          La orden de {formatearDinero(orden.total)} pasa a Emitida y ya no se le pueden agregar productos. Quien la creó
          recibe una notificación.
        </p>
      </Confirmacion>
    )
  }

  if (accion === 'recibir') {
    return (
      <Confirmacion titulo={`Recibir la orden ${orden.id}`} textoConfirmar="Recibir mercancía" {...comun}>
        <p>Se sumarán {formatearNumero(unidades)} unidades al stock y se registrará un movimiento de entrada por producto.</p>
      </Confirmacion>
    )
  }

  return (
    <Confirmacion titulo={`Cancelar la orden ${orden.id}`} textoConfirmar="Cancelar orden" peligro {...comun}>
      <p>La orden queda Cancelada y no se puede reactivar. El stock no cambia.</p>
      <Campo
        id="motivo-cancelacion"
        etiqueta="Motivo"
        opcional={!motivoObligatorio}
        error={motivoVacio ? 'Escribe el motivo: la orden ya fue emitida.' : undefined}
      >
        <AreaTexto
          id="motivo-cancelacion"
          maxLength={500}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          invalido={motivoVacio}
        />
      </Campo>
    </Confirmacion>
  )
}
