import type { RegistroAuditoria } from '../../api/tipos'
import estilos from './Auditoria.module.css'

function legible(valor: unknown): string {
  if (valor === undefined) return '—'
  if (valor === null) return 'vacío'
  if (typeof valor === 'boolean') return valor ? 'sí' : 'no'
  if (typeof valor === 'object') return JSON.stringify(valor)
  return String(valor)
}

/**
 * El valor anterior y el nuevo, campo por campo: `rol: Estandar → Administrador`. Solo se muestran los campos que
 * trae el registro (la API guarda los que cambiaron).
 */
export function CambioRegistro({ registro }: { registro: RegistroAuditoria }) {
  const campos = [...new Set([...Object.keys(registro.valorAnterior), ...Object.keys(registro.valorNuevo)])]

  return (
    <ul className={estilos.cambios}>
      {campos.map((campo) => {
        const antes = registro.valorAnterior[campo]
        const despues = registro.valorNuevo[campo]
        const cambio = legible(antes) !== legible(despues)
        return (
          <li key={campo}>
            <span className={estilos.campo}>{campo}:</span>{' '}
            {cambio ? (
              <>
                <span className={estilos.antes}>{legible(antes)}</span> → <span className={estilos.despues}>{legible(despues)}</span>
              </>
            ) : (
              <span>{legible(despues)}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
