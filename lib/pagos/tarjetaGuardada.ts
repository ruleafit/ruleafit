// Tarjeta guardada en el banco (pago por referencia, sql/123).

/** true si la caducidad AAMM que manda el banco ya ha pasado. Sin dato no se da por caducada. */
export function tarjetaCaducada(caducidad: string | null | undefined, hoy: Date = new Date()): boolean {
  if (!caducidad || !/^\d{4}$/.test(caducidad)) return false
  return caducidad < `${String(hoy.getFullYear()).slice(2)}${String(hoy.getMonth() + 1).padStart(2, '0')}`
}

/** «12/27» a partir de «2712», o null. */
export function caducidadLegible(caducidad: string | null | undefined): string | null {
  return caducidad && /^\d{4}$/.test(caducidad) ? `${caducidad.slice(2)}/${caducidad.slice(0, 2)}` : null
}
