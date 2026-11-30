import { describe, expect, it } from 'vitest'
import { formatearDinero, formatearFecha, formatearMes, formatearTamano } from './formato'

describe('formato', () => {
  it('una fecha UTC se muestra en hora de República Dominicana, también al cambiar de día', () => {
    // Preparar: las 03:59 UTC del 2 de diciembre son las 23:59 del 1 de diciembre en RD (UTC−4).
    const instante = '2026-12-02T03:59:00Z'

    // Actuar
    const texto = formatearFecha(instante)

    // Verificar
    expect(texto).toBe('01/12/2026 23:59')
  })

  it('una fecha vacía o inválida se muestra con un guion', () => {
    expect(formatearFecha(null)).toBe('—')
    expect(formatearFecha('no-es-fecha')).toBe('—')
  })

  it('el dinero se muestra en pesos dominicanos y la cotización con su moneda', () => {
    expect(formatearDinero(4250)).toBe('RD$4,250.00')
    expect(formatearDinero(69.96, 'USD')).toBe('US$69.96')
  })

  it('los tamaños y los meses se muestran legibles', () => {
    expect(formatearTamano(860160)).toBe('840 KB')
    expect(formatearTamano(1258291)).toBe('1.2 MB')
    expect(formatearMes('2026-11')).toBe('Noviembre 2026')
  })
})
