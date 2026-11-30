/** Arma la parte `?a=1&b=2` de una ruta con los filtros que tienen valor. */
export function conFiltros(ruta: string, filtros: Record<string, string | number | null | undefined>): string {
  const parametros = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && valor !== '') parametros.set(clave, String(valor))
  }
  const texto = parametros.toString()
  return texto ? `${ruta}?${texto}` : ruta
}

/** Rango de fechas `AAAA-MM-DD`, inclusivo y en hora de RD, como lo interpreta la API. */
export interface RangoFechas {
  desde: string
  hasta: string
}
