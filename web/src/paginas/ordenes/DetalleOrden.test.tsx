import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { EstadoOrden, OrdenCompra, UsuarioActual } from '../../api/tipos'
import { ContextoSesion, type ValorSesion } from '../../sesion/contexto'
import { DetalleOrden } from './DetalleOrden'

const administrador: UsuarioActual = { id: 1, nombre: 'Administrador', correo: 'admin@stockcore.test', rol: 'Administrador', permisos: [] }
const estandar: UsuarioActual = { id: 7, nombre: 'Almacén', correo: 'almacen@stockcore.test', rol: 'Estandar', permisos: [] }

function orden(estado: EstadoOrden): OrdenCompra {
  return {
    id: 12,
    proveedorId: 3,
    proveedor: 'Distribuidora Caribe',
    estado,
    creadaPorUsuarioId: 7,
    fechaCreacion: '2026-11-30T14:00:00Z',
    fechaEmision: estado === 'Borrador' ? null : '2026-11-30T15:00:00Z',
    fechaRecepcion: estado === 'Recibida' ? '2026-11-30T16:00:00Z' : null,
    recibidaPorUsuarioId: estado === 'Recibida' ? 1 : null,
    fechaCancelacion: null,
    motivoCancelacion: null,
    total: 4250,
    detalles: [{ productoId: 5, producto: 'Arroz 25 lb', cantidad: 5, costoUnitario: 850 }],
  }
}

/** Monta la página como si la API devolviera esa orden. */
async function mostrar(ordenDeLaApi: OrdenCompra, usuario: UsuarioActual) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (ruta: string) => {
      const cuerpo = ruta.startsWith('/api/ordenes-compra/') ? ordenDeLaApi : []
      return new Response(JSON.stringify(cuerpo), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }),
  )
  const sesion = { usuario, comprobando: false, aviso: null } as unknown as ValorSesion

  render(
    <ContextoSesion.Provider value={sesion}>
      <MemoryRouter initialEntries={[`/ordenes/${ordenDeLaApi.id}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/ordenes/:id" element={<DetalleOrden />} />
        </Routes>
      </MemoryRouter>
    </ContextoSesion.Provider>,
  )
  await screen.findByRole('heading', { name: `Orden ${ordenDeLaApi.id}` })
}

describe('detalle de una orden de compra', () => {
  it('en Borrador no ofrece «Recibir mercancía»: la máquina de estados no lo permite', async () => {
    // Preparar y actuar
    await mostrar(orden('Borrador'), administrador)

    // Verificar
    expect(screen.queryByRole('button', { name: 'Recibir mercancía' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Emitir orden' })).toBeTruthy()
  })

  it('en Recibida, estado terminal, no muestra ninguna transición', async () => {
    // Preparar y actuar
    await mostrar(orden('Recibida'), administrador)

    // Verificar
    for (const nombre of ['Emitir orden', 'Recibir mercancía', 'Cancelar orden']) {
      expect(screen.queryByRole('button', { name: nombre })).toBeNull()
    }
  })

  it('en Emitida, un Estándar sin el permiso ve cómo pedirlo en lugar del botón de recibir', async () => {
    // Preparar y actuar
    await mostrar(orden('Emitida'), estandar)

    // Verificar
    expect(screen.queryByRole('button', { name: 'Recibir mercancía' })).toBeNull()
    expect(screen.getByText(/necesitas el permiso Ordenes\.Recibir/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Solicitarlo' }).getAttribute('href')).toBe('/solicitudes?operacion=Ordenes.Recibir')
  })

  it('en Emitida, con el permiso aprobado, el Estándar sí ve «Recibir mercancía»', async () => {
    // Preparar y actuar
    await mostrar(orden('Emitida'), { ...estandar, permisos: ['Ordenes.Recibir'] })

    // Verificar
    expect(screen.getByRole('button', { name: 'Recibir mercancía' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancelar orden' })).toBeNull()
  })
})
