import { describe, expect, it } from 'vitest'
import type { UsuarioActual } from '../api/tipos'
import { puede } from './permisos'

const estandar = (permisos: string[] = []): UsuarioActual => ({
  id: 7,
  nombre: 'Almacén',
  correo: 'almacen@stockcore.test',
  rol: 'Estandar',
  permisos,
})

describe('puede()', () => {
  it('el Estándar no ve las operaciones de Administrador', () => {
    // Preparar
    const usuario = estandar()

    // Actuar
    const visibles = (['Productos.Crear', 'Ordenes.Emitir', 'Usuarios.CambiarRol', 'Auditoria.Consultar'] as const).map((op) =>
      puede(usuario, op),
    )

    // Verificar
    expect(visibles).toEqual([false, false, false, false])
  })

  it('el Estándar ve las operaciones que solo exigen sesión', () => {
    // Preparar
    const usuario = estandar()

    // Actuar y verificar
    expect(puede(usuario, 'Ordenes.Crear')).toBe(true)
    expect(puede(usuario, 'Documentos.Subir')).toBe(true)
  })

  it('sin el permiso Ordenes.Recibir el Estándar no ve «recibir», y con el permiso aprobado sí', () => {
    // Preparar
    const sinPermiso = estandar()
    const conPermiso = estandar(['Ordenes.Recibir'])

    // Actuar y verificar
    expect(puede(sinPermiso, 'Ordenes.Recibir')).toBe(false)
    expect(puede(conPermiso, 'Ordenes.Recibir')).toBe(true)
    // El permiso otorgado no abre otras operaciones de Administrador.
    expect(puede(conPermiso, 'Ordenes.Cancelar')).toBe(false)
  })

  it('el Administrador ve todo y sin usuario no se ve nada', () => {
    // Preparar
    const administrador: UsuarioActual = { ...estandar(), rol: 'Administrador' }

    // Actuar y verificar
    expect(puede(administrador, 'Auditoria.Consultar')).toBe(true)
    expect(puede(null, 'Productos.Listar')).toBe(false)
  })
})
