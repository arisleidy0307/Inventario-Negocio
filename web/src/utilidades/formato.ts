// Único lugar donde se formatean fechas, montos y tamaños (RD-11 en la interfaz):
// el mismo instante se ve igual en todas las pantallas, siempre en hora de República Dominicana.

const ZONA_RD = 'America/Santo_Domingo'

const formatoFechaHora = new Intl.DateTimeFormat('es-DO', {
  timeZone: ZONA_RD,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const formatoNumero = new Intl.NumberFormat('es-DO')

/** `2026-12-02T03:59:00Z` → `01/12/2026 23:59` (hora de RD). */
export function formatearFecha(iso: string | null | undefined): string {
  if (!iso) return '—'
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return '—'
  const partes = Object.fromEntries(formatoFechaHora.formatToParts(fecha).map((p) => [p.type, p.value]))
  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`
}

/** Solo el día, en hora de RD: `01/12/2026`. */
export function formatearDia(iso: string | null | undefined): string {
  return formatearFecha(iso).split(' ')[0]
}

const formatosMoneda = new Map<string, Intl.NumberFormat>()

/** Montos en DOP por defecto (`RD$4,250.00`); la cotización pasa su propia moneda. */
export function formatearDinero(monto: number, moneda = 'DOP'): string {
  let formato = formatosMoneda.get(moneda)
  if (!formato) {
    formato = new Intl.NumberFormat('es-DO', { style: 'currency', currency: moneda })
    formatosMoneda.set(moneda, formato)
  }
  return formato.format(monto)
}

export function formatearNumero(valor: number): string {
  return formatoNumero.format(valor)
}

/** `1258291` → `1.2 MB`, `860160` → `840 KB`. */
export function formatearTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

const formatoMes = new Intl.DateTimeFormat('es-DO', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** `2026-11` → `Noviembre 2026`. */
export function formatearMes(mes: string): string {
  const [anio, numero] = mes.split('-').map(Number)
  if (!anio || !numero) return mes
  const texto = formatoMes.format(new Date(Date.UTC(anio, numero - 1, 1))).replace(' de ', ' ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
