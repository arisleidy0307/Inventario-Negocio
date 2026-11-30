import { useState } from 'react'
import type { ErrorApi } from '../../api/cliente'
import type { Mensaje, Rol, UsuarioResumen } from '../../api/tipos'
import { cambiarRol, desactivarUsuario, forzarRestablecimiento, reactivarUsuario } from '../../api/usuarios'
import { Campo, Selector } from '../../componentes/Campo'
import { Confirmacion } from '../../componentes/Confirmacion'
import { nombreRol } from '../../utilidades/etiquetas'
import { cambioAjeno, useEnvio } from '../../utilidades/useEnvio'

export type TipoAccion = 'rol' | 'desactivar' | 'reactivar' | 'forzar'

interface Props {
  tipo: TipoAccion
  usuario: UsuarioResumen
  onCerrar: () => void
  onHecha: (mensaje: string) => void
  /** Un 409 o 404: el usuario cambió mientras tanto. */
  onCambioAjeno: (error: ErrorApi) => void
}

const TITULOS: Record<TipoAccion, string> = {
  rol: 'Cambiar el rol',
  desactivar: 'Desactivar la cuenta',
  reactivar: 'Reactivar la cuenta',
  forzar: 'Forzar el restablecimiento de contraseña',
}

/** Confirmación de cada acción del Administrador sobre un usuario. */
export function AccionUsuario({ tipo, usuario, onCerrar, onHecha, onCambioAjeno }: Props) {
  const { enviando, intentar, error } = useEnvio()
  const [rol, setRol] = useState<Rol>(usuario.rol === 'Administrador' ? 'Estandar' : 'Administrador')

  async function confirmar() {
    const peticiones: Record<TipoAccion, () => Promise<Mensaje>> = {
      rol: () => cambiarRol(usuario.id, rol),
      desactivar: () => desactivarUsuario(usuario.id),
      reactivar: () => reactivarUsuario(usuario.id),
      forzar: () => forzarRestablecimiento(usuario.id),
    }
    const resultado = await intentar(peticiones[tipo])
    if (resultado.ok) onHecha(resultado.valor.mensaje)
    else if (cambioAjeno(resultado.error)) onCambioAjeno(resultado.error)
  }

  const textos: Record<TipoAccion, { boton: string; cuerpo: string }> = {
    rol: { boton: 'Cambiar rol', cuerpo: `Rol actual de ${usuario.nombre}: ${nombreRol(usuario.rol)}.` },
    desactivar: {
      boton: 'Desactivar',
      cuerpo: `${usuario.nombre} no podrá iniciar sesión y sus sesiones abiertas se cerrarán. Puedes reactivarla después.`,
    },
    reactivar: { boton: 'Reactivar', cuerpo: `${usuario.nombre} podrá volver a iniciar sesión con su contraseña.` },
    forzar: {
      boton: 'Forzar restablecimiento',
      cuerpo: `${usuario.nombre} no podrá entrar con su contraseña actual y recibirá un código por correo para definir una nueva.`,
    },
  }

  return (
    <Confirmacion
      titulo={TITULOS[tipo]}
      textoConfirmar={textos[tipo].boton}
      peligro={tipo === 'desactivar' || tipo === 'forzar'}
      onConfirmar={confirmar}
      onCancelar={onCerrar}
      enviando={enviando}
      error={error?.message}
    >
      <p>{textos[tipo].cuerpo}</p>
      {tipo === 'rol' && (
        <Campo id="rol-nuevo" etiqueta="Rol nuevo">
          <Selector id="rol-nuevo" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
            <option value="Administrador">Administrador</option>
            <option value="Estandar">Estándar</option>
          </Selector>
        </Campo>
      )}
    </Confirmacion>
  )
}
