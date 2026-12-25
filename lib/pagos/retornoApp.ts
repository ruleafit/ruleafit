// Pago desde la app de iPhone (Capacitor). La app no puede enviar el formulario a la pasarela desde su visor:
// Capacitor saca las direcciones ajenas a Safari y se perderían los datos firmados. Se abre una página propia
// (/pagos/pasarela) en el navegador de la app, que envía el formulario, y al terminar el banco devuelve a
// /pagos/app, que ofrece volver a la app. Funciones puras, sin Next ni navegador.

const DESTINOS = new Set([
  '/pagos/ok',
  '/pagos/ko',
  '/mis-reservas?pestana=bonos&pago=ok',
  '/pro?pago=ok',
  '/pro?pago=ko',
])

/** Únicas direcciones a las que la página puente envía un formulario (la última, el simulador de pruebas). */
const PASARELAS = new Set([
  'https://sis.redsys.es/sis/realizarPago',
  'https://sis-t.redsys.es:25443/sis/realizarPago',
  '/api/payments/mock-tpv',
])

const CAMPOS = ['Ds_SignatureVersion', 'Ds_MerchantParameters', 'Ds_Signature'] as const
const ENLACE_PAGO = 'com.ruleafit.app://pago'

export const esDestinoValido = (destino: unknown): destino is string =>
  typeof destino === 'string' && DESTINOS.has(destino)

/** URL de vuelta que se le da al banco: la de siempre o, desde la app, la página con «Volver a la app». */
export function urlRetorno(sitio: string, destino: string, enApp: boolean): string {
  return enApp ? `${sitio}/pagos/app?destino=${encodeURIComponent(destino)}` : `${sitio}${destino}`
}

export const enlaceVolverApp = (destino: string): string => `${ENLACE_PAGO}?destino=${encodeURIComponent(destino)}`

/** Destino de un enlace de vuelta del pago, o null si no lo es o no está permitido. */
export function destinoDeEnlaceApp(enlace: string): string | null {
  if (!enlace.startsWith(`${ENLACE_PAGO}?`)) return null
  const destino = new URLSearchParams(enlace.slice(ENLACE_PAGO.length + 1)).get('destino')
  return esDestinoValido(destino) ? destino : null
}

/** El formulario viaja tras la «#», que el navegador no envía al servidor. */
export const codificarEnvio = (url: string, campos: Record<string, string>): string =>
  encodeURIComponent(JSON.stringify({ url, campos }))

/** Solo acepta una pasarela conocida, los tres campos firmados y nuestro código de comercio. */
export function leerEnvio(
  fragmento: string,
  codigoComercio: string
): { url: string; campos: Record<string, string> } | null {
  try {
    const { url, campos } = JSON.parse(decodeURIComponent(fragmento.replace(/^#/, '')))
    if (!PASARELAS.has(url) || CAMPOS.some((n) => typeof campos?.[n] !== 'string')) return null
    const parametros = JSON.parse(atob(campos.Ds_MerchantParameters))
    if (!codigoComercio || parametros.DS_MERCHANT_MERCHANTCODE !== codigoComercio) return null
    return { url, campos: Object.fromEntries(CAMPOS.map((n) => [n, campos[n]])) }
  } catch {
    return null
  }
}
