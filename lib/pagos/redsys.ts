import { createCipheriv, createHmac, randomInt, timingSafeEqual } from 'node:crypto'

// Cobro con tarjeta o Bizum en el TPV virtual de CaixaBank (plataforma Redsys,
// firma HMAC_SHA256_V1). Solo servidor: usa la clave secreta del comercio.
// Ruleafit nunca ve datos de tarjeta: el alumno los escribe en la página del banco.

export type ConfigRedsys = {
  /** Código de comercio (FUC), variable REDSYS_MERCHANT_CODE. */
  codigoComercio: string
  /** Número de terminal, normalmente "1" (REDSYS_TERMINAL). */
  terminal: string
  /** Clave secreta del comercio en base64 (REDSYS_SECRET_KEY). */
  claveSecreta: string
  /** Dirección de la pasarela: pruebas o producción (REDSYS_URL). */
  urlPasarela: string
}

export type PeticionPago = {
  /** Pedido de 4 a 12 caracteres: las 4 primeras cifras, el resto letras o cifras. */
  pedido: string
  /** Importe en céntimos enteros. */
  importeCentimos: number
  /** Dirección que el banco llama (webhook) al terminar el pago. */
  urlNotificacion: string
  urlOk: string
  urlKo: string
  /** "tarjeta" (por defecto), "bizum" o "googlepay". */
  metodo?: 'tarjeta' | 'bizum' | 'googlepay'
  /** Primer pago de una suscripción: pide al banco guardar la tarjeta para cobros periódicos (solo tarjeta). */
  guardarTarjeta?: boolean
  /** Reserva suelta: el usuario marca «guardar mi tarjeta» para no escribirla la próxima vez (sql/123). */
  recordarTarjeta?: boolean
  /** Reserva suelta con la tarjeta ya guardada: referencia del banco y operación original. */
  tarjetaGuardada?: { identificador: string; cofTxnid?: string | null }
}

export type FormularioRedsys = {
  url: string
  campos: {
    Ds_SignatureVersion: 'HMAC_SHA256_V1'
    Ds_MerchantParameters: string
    Ds_Signature: string
  }
}

export const CONCEPTO_COMERCIAL = 'RULEAFIT'
const MONEDA_EURO = '978'
const TRANSACCION_AUTORIZACION = '0'
const IDIOMA_ESPANOL = '001'

/** Configuración tomada de las variables de entorno; falla si falta alguna. */
export function configRedsysDesdeEntorno(env: NodeJS.ProcessEnv = process.env): ConfigRedsys {
  const cfg = {
    codigoComercio: env.REDSYS_MERCHANT_CODE,
    terminal: env.REDSYS_TERMINAL || '1',
    claveSecreta: env.REDSYS_SECRET_KEY,
    urlPasarela: env.REDSYS_URL,
  }
  const faltan = Object.entries({
    REDSYS_MERCHANT_CODE: cfg.codigoComercio,
    REDSYS_SECRET_KEY: cfg.claveSecreta,
    REDSYS_URL: cfg.urlPasarela,
  })
    .filter(([, valor]) => !valor)
    .map(([nombre]) => nombre)
  if (faltan.length) throw new Error(`Faltan variables de entorno de Redsys: ${faltan.join(', ')}`)
  return cfg as ConfigRedsys
}

/** Número de pedido válido: 4 primeras cifras y hasta 12 caracteres alfanuméricos. */
export function esPedidoValido(pedido: string): boolean {
  return /^\d{4}[0-9A-Za-z]{0,8}$/.test(pedido)
}

/** Pedido nuevo de 12 caracteres (4 cifras + 8 letras mayúsculas o cifras), aleatorio. */
export function nuevoPedido(): string {
  const alfabeto = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  let pedido = String(randomInt(1000, 10000)) // 4 cifras
  for (let i = 0; i < 8; i++) pedido += alfabeto[randomInt(alfabeto.length)]
  return pedido
}

/**
 * Clave de firma de un pedido: se cifra el número de pedido (relleno con ceros
 * hasta múltiplo de 8 bytes) con 3DES-CBC, IV de ceros y sin relleno, usando la
 * clave secreta del comercio. El resultado es la clave del HMAC de esa operación.
 */
export function derivarClavePedido(claveSecretaBase64: string, pedido: string): Buffer {
  const clave = Buffer.from(claveSecretaBase64, 'base64')
  if (clave.length !== 24) throw new Error('La clave secreta de Redsys debe tener 24 bytes (base64)')
  const bytes = Buffer.from(pedido, 'utf8')
  const relleno = (8 - (bytes.length % 8)) % 8
  const entrada = Buffer.concat([bytes, Buffer.alloc(relleno)])
  const cifrador = createCipheriv('des-ede3-cbc', clave, Buffer.alloc(8))
  cifrador.setAutoPadding(false)
  return Buffer.concat([cifrador.update(entrada), cifrador.final()])
}

/** Firma (base64 estándar) de los parámetros ya codificados en base64. */
export function firmarParametros(claveSecretaBase64: string, pedido: string, parametrosBase64: string): string {
  const claveOperacion = derivarClavePedido(claveSecretaBase64, pedido)
  return createHmac('sha256', claveOperacion).update(parametrosBase64).digest('base64')
}

/** Crea los campos firmados del formulario que se envía a la pasarela. */
export function crearPeticionPago(cfg: ConfigRedsys, peticion: PeticionPago): FormularioRedsys {
  if (!esPedidoValido(peticion.pedido)) throw new Error('Número de pedido no válido para Redsys')
  if (!Number.isInteger(peticion.importeCentimos) || peticion.importeCentimos <= 0) {
    throw new Error('El importe debe ser un número entero de céntimos mayor que cero')
  }

  const parametros: Record<string, string> = {
    DS_MERCHANT_AMOUNT: String(peticion.importeCentimos),
    DS_MERCHANT_ORDER: peticion.pedido,
    DS_MERCHANT_MERCHANTCODE: cfg.codigoComercio,
    DS_MERCHANT_CURRENCY: MONEDA_EURO,
    DS_MERCHANT_TRANSACTIONTYPE: TRANSACCION_AUTORIZACION,
    DS_MERCHANT_TERMINAL: cfg.terminal,
    DS_MERCHANT_MERCHANTURL: peticion.urlNotificacion,
    DS_MERCHANT_URLOK: peticion.urlOk,
    DS_MERCHANT_URLKO: peticion.urlKo,
    DS_MERCHANT_MERCHANTNAME: CONCEPTO_COMERCIAL,
    DS_MERCHANT_PRODUCTDESCRIPTION: CONCEPTO_COMERCIAL,
    DS_MERCHANT_CONSUMERLANGUAGE: IDIOMA_ESPANOL,
  }
  // Botón directo: Bizum "z", Google Pay "xpay". En el pago con tarjeta no se manda el parámetro, para que la página
  // del banco ofrezca también lo que tenga activado el terminal (Google Pay, Apple Pay,
  // Bizum). Redsys no admite combinar "C" y "xpay". La suscripción va solo con tarjeta.
  if (peticion.metodo === 'bizum') parametros.DS_MERCHANT_PAYMETHODS = 'z'
  else if (peticion.metodo === 'googlepay') parametros.DS_MERCHANT_PAYMETHODS = 'xpay'
  else if (peticion.guardarTarjeta) parametros.DS_MERCHANT_PAYMETHODS = 'C'
  if (peticion.guardarTarjeta) {
    if (peticion.metodo === 'bizum' || peticion.metodo === 'googlepay') throw new Error('La suscripción solo se puede pagar con tarjeta')
    // Credencial almacenada (COF): el titular la autoriza ahora y los cobros siguientes son recurrentes.
    parametros.DS_MERCHANT_IDENTIFIER = 'REQUIRED'
    parametros.DS_MERCHANT_COF_INI = 'S'
    parametros.DS_MERCHANT_COF_TYPE = 'R'
  }

  // Pago por referencia con el cliente delante: COF tipo «C» (no es periódico). El banco pide la confirmación que toque.
  if (peticion.recordarTarjeta || peticion.tarjetaGuardada) {
    if ((peticion.metodo && peticion.metodo !== 'tarjeta') || peticion.guardarTarjeta) {
      throw new Error('La tarjeta solo se puede guardar o usar al pagar con tarjeta')
    }
    parametros.DS_MERCHANT_PAYMETHODS = 'C'
    parametros.DS_MERCHANT_COF_TYPE = 'C'
    const guardada = peticion.tarjetaGuardada
    parametros.DS_MERCHANT_IDENTIFIER = guardada ? guardada.identificador : 'REQUIRED'
    parametros.DS_MERCHANT_COF_INI = guardada ? 'N' : 'S'
    if (guardada?.cofTxnid) parametros.DS_MERCHANT_COF_TXNID = guardada.cofTxnid
  }

  const parametrosBase64 = Buffer.from(JSON.stringify(parametros), 'utf8').toString('base64')
  return {
    url: cfg.urlPasarela,
    campos: {
      Ds_SignatureVersion: 'HMAC_SHA256_V1',
      Ds_MerchantParameters: parametrosBase64,
      Ds_Signature: firmarParametros(cfg.claveSecreta, peticion.pedido, parametrosBase64),
    },
  }
}

export type NotificacionRedsys = {
  /** Firma válida. Si es false NO se debe confiar en nada de `parametros`. */
  valida: boolean
  parametros: Record<string, string>
  pedido: string | null
  /** Importe en céntimos según el banco, o null si falta. */
  importeCentimos: number | null
  /** Pago autorizado (código de respuesta de 0 a 99). */
  autorizado: boolean
  codigoRespuesta: string | null
  codigoAutorizacion: string | null
  /** Código del método con el que se pagó, tal como lo manda el banco (Ds_ProcessedPayMethod). Sin interpretar. */
  metodoBanco: string | null
  /** Referencia de la tarjeta guardada y operación original (solo si se pidió guardarTarjeta). */
  identificadorTarjeta: string | null
  cofTxnid: string | null
  /** Caducidad (AAMM) y 4 últimas cifras de la tarjeta, si el banco las manda. */
  caducidadTarjeta: string | null
  ultimos4: string | null
}

function aBase64Estandar(valor: string): string {
  return valor.replace(/-/g, '+').replace(/_/g, '/')
}

function aBase64Url(valor: string): string {
  return valor.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Verifica el aviso del banco (webhook). La firma llega en base64 "seguro para
 * URL"; se compara de forma segura en tiempo constante. Si la firma o los
 * parámetros no son válidos devuelve valida=false.
 */
export function verificarNotificacion(
  claveSecretaBase64: string,
  entrada: { Ds_MerchantParameters?: string; Ds_Signature?: string }
): NotificacionRedsys {
  const invalida: NotificacionRedsys = {
    valida: false,
    parametros: {},
    pedido: null,
    importeCentimos: null,
    autorizado: false,
    codigoRespuesta: null,
    codigoAutorizacion: null,
    metodoBanco: null,
    identificadorTarjeta: null,
    cofTxnid: null,
    caducidadTarjeta: null,
    ultimos4: null,
  }

  const parametrosBase64 = entrada.Ds_MerchantParameters
  const firmaRecibida = entrada.Ds_Signature
  if (!parametrosBase64 || !firmaRecibida) return invalida

  let parametros: Record<string, string>
  try {
    const json = Buffer.from(aBase64Estandar(parametrosBase64), 'base64').toString('utf8')
    parametros = JSON.parse(json)
  } catch {
    return invalida
  }

  // Redsys envía los nombres con distinta capitalización según la operación.
  const buscar = (nombre: string): string | null => {
    const clave = Object.keys(parametros).find((k) => k.toUpperCase() === nombre.toUpperCase())
    return clave ? String(parametros[clave]) : null
  }

  const pedido = buscar('Ds_Order')
  if (!pedido) return { ...invalida, parametros }

  let firmaEsperada: string
  try {
    firmaEsperada = firmarParametros(claveSecretaBase64, pedido, aBase64Estandar(parametrosBase64))
  } catch {
    return { ...invalida, parametros }
  }

  const a = Buffer.from(aBase64Url(firmaEsperada))
  const b = Buffer.from(aBase64Url(firmaRecibida))
  const valida = a.length === b.length && timingSafeEqual(a, b)
  if (!valida) return { ...invalida, parametros }

  const respuesta = buscar('Ds_Response')
  const importe = buscar('Ds_Amount')
  const metodo = buscar('Ds_ProcessedPayMethod')
  const numeroRespuesta = respuesta !== null && /^\d{1,4}$/.test(respuesta) ? Number(respuesta) : null

  return {
    valida: true,
    parametros,
    pedido,
    importeCentimos: importe !== null && /^\d+$/.test(importe) ? Number(importe) : null,
    autorizado: numeroRespuesta !== null && numeroRespuesta >= 0 && numeroRespuesta <= 99,
    codigoRespuesta: respuesta,
    codigoAutorizacion: buscar('Ds_AuthorisationCode'),
    metodoBanco: metodo !== null && /^[A-Za-z0-9]{1,10}$/.test(metodo) ? metodo : null,
    identificadorTarjeta: buscar('Ds_Merchant_Identifier'),
    cofTxnid: buscar('Ds_Merchant_Cof_Txnid'),
    caducidadTarjeta: buscar('Ds_ExpiryDate')?.match(/^\d{4}$/)?.[0] ?? null,
    ultimos4: buscar('Ds_Card_Number')?.match(/\d{4}$/)?.[0] ?? null,
  }
}

// ---------------------------------------------------------------------------
// Devoluciones (transacción tipo 3) por el servicio REST de Redsys.
// ---------------------------------------------------------------------------

const TRANSACCION_DEVOLUCION = '3'

/** Dirección del servicio REST: REDSYS_REST_URL o, si falta, derivada de REDSYS_URL. */
export function urlRestRedsys(cfg: ConfigRedsys, env: NodeJS.ProcessEnv = process.env): string {
  if (env.REDSYS_REST_URL) return env.REDSYS_REST_URL
  return cfg.urlPasarela.replace(/\/sis\/realizarPago\/?$/, '/sis/rest/trataPeticionREST')
}

/** Petición firmada de devolución total o parcial de un pedido ya cobrado. */
export function crearPeticionDevolucion(
  cfg: ConfigRedsys,
  datos: { pedido: string; importeCentimos: number }
): FormularioRedsys['campos'] {
  if (!esPedidoValido(datos.pedido)) throw new Error('Número de pedido no válido para Redsys')
  if (!Number.isInteger(datos.importeCentimos) || datos.importeCentimos <= 0) {
    throw new Error('El importe debe ser un número entero de céntimos mayor que cero')
  }
  const parametros = {
    DS_MERCHANT_AMOUNT: String(datos.importeCentimos),
    DS_MERCHANT_ORDER: datos.pedido,
    DS_MERCHANT_MERCHANTCODE: cfg.codigoComercio,
    DS_MERCHANT_CURRENCY: MONEDA_EURO,
    DS_MERCHANT_TRANSACTIONTYPE: TRANSACCION_DEVOLUCION,
    DS_MERCHANT_TERMINAL: cfg.terminal,
  }
  const parametrosBase64 = Buffer.from(JSON.stringify(parametros), 'utf8').toString('base64')
  return {
    Ds_SignatureVersion: 'HMAC_SHA256_V1',
    Ds_MerchantParameters: parametrosBase64,
    Ds_Signature: firmarParametros(cfg.claveSecreta, datos.pedido, parametrosBase64),
  }
}

export type ResultadoDevolucion = {
  /** 'confirmada': el banco la aceptó (0900). 'rechazada': el banco dijo que no. 'desconocido': sin respuesta fiable. */
  resultado: 'confirmada' | 'rechazada' | 'desconocido'
  codigoRespuesta: string | null
  detalle?: string
}

/** Interpreta la respuesta del banco a una devolución. Solo "0900" confirma. */
export function interpretarRespuestaDevolucion(
  claveSecretaBase64: string,
  pedido: string,
  cuerpo: unknown
): ResultadoDevolucion {
  const c = (cuerpo ?? {}) as Record<string, unknown>
  // Error de formato/firma devuelto por el banco antes de procesar: no se movió dinero.
  if (typeof c.errorCode === 'string') {
    return { resultado: 'rechazada', codigoRespuesta: c.errorCode, detalle: 'error del banco' }
  }
  const n = verificarNotificacion(claveSecretaBase64, {
    Ds_MerchantParameters: typeof c.Ds_MerchantParameters === 'string' ? c.Ds_MerchantParameters : undefined,
    Ds_Signature: typeof c.Ds_Signature === 'string' ? c.Ds_Signature : undefined,
  })
  if (!n.valida || n.pedido !== pedido) {
    return { resultado: 'desconocido', codigoRespuesta: null, detalle: 'respuesta sin firma válida' }
  }
  if (n.codigoRespuesta === '0900') return { resultado: 'confirmada', codigoRespuesta: '0900' }
  return { resultado: 'rechazada', codigoRespuesta: n.codigoRespuesta }
}

/** Motivo técnico de un fallo de red: solo nombre y código del error, nunca datos de la petición. */
function causaDeRed(e: unknown): string {
  const err = e as { name?: string; cause?: { code?: string } } | null
  return [err?.name, err?.cause?.code].filter(Boolean).join(' ') || 'desconocido'
}

/** Envía la devolución al banco. Nunca lanza por fallos de red: devuelve 'desconocido'. */
export async function solicitarDevolucion(
  cfg: ConfigRedsys,
  datos: { pedido: string; importeCentimos: number },
  llamar: typeof fetch = fetch
): Promise<ResultadoDevolucion> {
  const campos = crearPeticionDevolucion(cfg, datos)
  let respuesta: Response
  try {
    respuesta = await llamar(urlRestRedsys(cfg), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(campos),
      signal: AbortSignal.timeout(20_000),
    })
  } catch (e) {
    return { resultado: 'desconocido', codigoRespuesta: null, detalle: `sin respuesta del banco (${causaDeRed(e)})` }
  }
  if (!respuesta.ok) {
    return { resultado: 'desconocido', codigoRespuesta: null, detalle: `HTTP ${respuesta.status}` }
  }
  let cuerpo: unknown
  try {
    cuerpo = await respuesta.json()
  } catch {
    return { resultado: 'desconocido', codigoRespuesta: null, detalle: 'respuesta no válida' }
  }
  return interpretarRespuestaDevolucion(cfg.claveSecreta, datos.pedido, cuerpo)
}

// ---------------------------------------------------------------------------
// Cobro recurrente con tarjeta guardada (suscripción), iniciado por el comercio (MIT), por REST.
// Parámetros según la documentación de Redsys de credenciales almacenadas: A CONFIRMAR con CaixaBank al
// contratar el TPV; hasta entonces solo se ha probado contra el simulador.
// ---------------------------------------------------------------------------

export type DatosCobroRecurrente = {
  pedido: string
  importeCentimos: number
  identificadorTarjeta: string
  cofTxnid: string | null
}

export function crearPeticionCobroRecurrente(cfg: ConfigRedsys, datos: DatosCobroRecurrente): FormularioRedsys['campos'] {
  if (!esPedidoValido(datos.pedido)) throw new Error('Número de pedido no válido para Redsys')
  if (!Number.isInteger(datos.importeCentimos) || datos.importeCentimos <= 0) {
    throw new Error('El importe debe ser un número entero de céntimos mayor que cero')
  }
  if (!datos.identificadorTarjeta) throw new Error('No hay tarjeta guardada')
  const parametros: Record<string, string> = {
    DS_MERCHANT_AMOUNT: String(datos.importeCentimos),
    DS_MERCHANT_ORDER: datos.pedido,
    DS_MERCHANT_MERCHANTCODE: cfg.codigoComercio,
    DS_MERCHANT_CURRENCY: MONEDA_EURO,
    DS_MERCHANT_TRANSACTIONTYPE: TRANSACCION_AUTORIZACION,
    DS_MERCHANT_TERMINAL: cfg.terminal,
    DS_MERCHANT_IDENTIFIER: datos.identificadorTarjeta,
    DS_MERCHANT_COF_INI: 'N',
    DS_MERCHANT_COF_TYPE: 'R',
    DS_MERCHANT_DIRECTPAYMENT: 'true',
    DS_MERCHANT_EXCEP_SCA: 'MIT',
  }
  if (datos.cofTxnid) parametros.DS_MERCHANT_COF_TXNID = datos.cofTxnid
  const parametrosBase64 = Buffer.from(JSON.stringify(parametros), 'utf8').toString('base64')
  return {
    Ds_SignatureVersion: 'HMAC_SHA256_V1',
    Ds_MerchantParameters: parametrosBase64,
    Ds_Signature: firmarParametros(cfg.claveSecreta, datos.pedido, parametrosBase64),
  }
}

export type ResultadoCobroRecurrente = {
  /** 'cobrado': autorizado (0000-0099). 'denegado': el banco dijo que no. 'desconocido': sin respuesta fiable. */
  resultado: 'cobrado' | 'denegado' | 'desconocido'
  codigoRespuesta: string | null
  detalle?: string
}

/** Pide el cobro periódico. Nunca lanza por fallos de red: devuelve 'desconocido' (no reintentar a ciegas). */
export async function solicitarCobroRecurrente(
  cfg: ConfigRedsys,
  datos: DatosCobroRecurrente,
  llamar: typeof fetch = fetch
): Promise<ResultadoCobroRecurrente> {
  const dudoso = (detalle: string): ResultadoCobroRecurrente => ({ resultado: 'desconocido', codigoRespuesta: null, detalle })
  const campos = crearPeticionCobroRecurrente(cfg, datos)
  let cuerpo: Record<string, unknown>
  try {
    const respuesta = await llamar(urlRestRedsys(cfg), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(campos),
      signal: AbortSignal.timeout(20_000),
    })
    if (!respuesta.ok) return dudoso(`HTTP ${respuesta.status}`)
    cuerpo = ((await respuesta.json()) ?? {}) as Record<string, unknown>
  } catch {
    return dudoso('sin respuesta del banco')
  }
  if (typeof cuerpo.errorCode === 'string') {
    return { resultado: 'denegado', codigoRespuesta: cuerpo.errorCode, detalle: 'error del banco' }
  }
  const n = verificarNotificacion(cfg.claveSecreta, {
    Ds_MerchantParameters: typeof cuerpo.Ds_MerchantParameters === 'string' ? cuerpo.Ds_MerchantParameters : undefined,
    Ds_Signature: typeof cuerpo.Ds_Signature === 'string' ? cuerpo.Ds_Signature : undefined,
  })
  if (!n.valida || n.pedido !== datos.pedido) return dudoso('respuesta sin firma válida')
  if (n.autorizado && n.importeCentimos === datos.importeCentimos) {
    return { resultado: 'cobrado', codigoRespuesta: n.codigoRespuesta }
  }
  if (n.autorizado) return dudoso('importe distinto')
  return { resultado: 'denegado', codigoRespuesta: n.codigoRespuesta }
}
