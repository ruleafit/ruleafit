import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { configRedsysDesdeEntorno, crearPeticionPago, nuevoPedido } from '../../../../lib/pagos/redsys.ts'
import { calcularDesglose, totalCoincide } from '../../../../lib/pagos/dinero.ts'
import { urlAvisoBanco } from '../../../../lib/pagos/urlAviso.ts'
import { urlRetorno } from '../../../../lib/pagos/retornoApp.ts'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'

const PRECIO_CAMBIADO = 'El precio no coincide con el que se te ha mostrado. Recarga la página y revisa el desglose antes de pagar.'

// Inicia el pago de una sesión (claseId) o de un bono (bonoId, sql/107). El alumno envía su token de sesión de Supabase
// (Authorization: Bearer ...). El importe NUNCA viene del
// navegador: lo calcula la base de datos desde el precio de la sesión. El navegador
// envía además el total que ha ENSEÑADO (totalCentimos), solo para comprobarlo: si no
// coincide con el del servidor no se redirige al banco.
// Devuelve el formulario firmado al que el navegador redirige al banco.
// Mientras PAGOS_ACTIVOS no sea "true" responde 503 y no hace nada.
export async function POST(request) {
  if (process.env.PAGOS_ACTIVOS !== 'true') {
    return NextResponse.json({ error: 'Los pagos online no están activados todavía.' }, { status: 503 })
  }

  const cabecera = request.headers.get('authorization') || ''
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7).trim() : ''
  if (!token) {
    return NextResponse.json({ error: 'Debes iniciar sesión para pagar.' }, { status: 401 })
  }

  let claseId, bonoId, metodo, totalCentimos, enApp, guardarTarjeta, usarGuardada
  try {
    ;({ claseId, bonoId, metodo, totalCentimos, enApp, guardarTarjeta, usarGuardada } = await request.json())
  } catch {
    return NextResponse.json({ error: 'Cuerpo no válido' }, { status: 400 })
  }
  const esBono = bonoId !== undefined
  const id = esBono ? bonoId : claseId
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) || (esBono && claseId !== undefined)) {
    return NextResponse.json({ error: esBono ? 'Bono no válido' : 'Sesión no válida' }, { status: 400 })
  }
  const metodoPago = metodo === 'bizum' || metodo === 'googlepay' ? metodo : 'tarjeta'

  // Cliente con la sesión del alumno: crear_cobro() usa auth.uid().
  const supabaseUsuario = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    }
  )

  let cfg
  try {
    cfg = configRedsysDesdeEntorno()
  } catch (e) {
    console.error('Redsys sin configurar:', e.message)
    return NextResponse.json({ error: 'El pago no está disponible ahora mismo.' }, { status: 503 })
  }

  // Antes de crear el cobro: el total visto debe ser el que sale del precio actual (misma función que el navegador).
  const { data: sesionActual, error: errorSesion } = await supabaseUsuario
    .from(esBono ? 'bonos' : 'clases')
    .select('precio')
    .eq('id', id)
    .maybeSingle()
  if (errorSesion) {
    return NextResponse.json({ error: 'No se ha podido iniciar el pago.' }, { status: 500 })
  }
  const desglose = calcularDesglose(sesionActual?.precio)
  if (!desglose || !totalCoincide(totalCentimos, desglose.totalCentimos)) {
    return NextResponse.json({ error: PRECIO_CAMBIADO }, { status: 409 })
  }

  // Tarjeta guardada (sql/123): se lee antes de crear el cobro, por el usuario del token y nunca por lo que diga el navegador.
  let tarjetaGuardada
  if (usarGuardada === true && metodoPago === 'tarjeta') {
    const { data: auth } = await supabaseUsuario.auth.getUser(token)
    const { data: guardada } = auth?.user
      ? await supabaseAdmin.from('tarjetas_guardadas').select('identificador, cof_txnid').eq('usuario_id', auth.user.id).maybeSingle()
      : { data: null }
    if (!guardada) {
      return NextResponse.json({ error: 'No encontramos tu tarjeta guardada. Elige «Otra tarjeta».' }, { status: 409 })
    }
    tarjetaGuardada = { identificador: guardada.identificador, cofTxnid: guardada.cof_txnid }
  }

  // El pedido es aleatorio; si choca con otro (casi imposible) se reintenta.
  let cobro = null
  let errorCobro = null
  for (let intento = 0; intento < 3 && !cobro; intento++) {
    const pedido = nuevoPedido()
    const { data, error } = await supabaseUsuario.rpc(esBono ? 'crear_cobro_bono' : 'crear_cobro', {
      ...(esBono ? { p_bono_id: id } : { p_clase_id: id }),
      p_pedido: pedido,
      // En la base Google Pay es un pago con tarjeta; el botón pulsado se anota aparte (sql/122).
      p_metodo: metodoPago === 'bizum' ? 'bizum' : 'tarjeta',
    })
    if (error && error.code === '23505') continue // pedido repetido
    if (error) {
      errorCobro = error
      break
    }
    cobro = data
  }

  if (!cobro) {
    // Los mensajes de las excepciones de la base de datos están pensados para el usuario.
    const permitido = errorCobro && ['P0001', 'P0002', '42501', '28000'].includes(errorCobro.code)
    if (!permitido) console.error('crear_cobro falló:', errorCobro?.code)
    return NextResponse.json(
      { error: permitido ? errorCobro.message : 'No se ha podido iniciar el pago.' },
      { status: permitido ? 400 : 500 }
    )
  }

  // Y el importe que ha calculado la base de datos también (el precio pudo cambiar entre medias). El cobro queda
  // en 'creado' sin enviarse al banco, así que nunca se llega a pagar.
  if (!totalCoincide(totalCentimos, cobro.importe_centimos)) {
    return NextResponse.json({ error: PRECIO_CAMBIADO }, { status: 409 })
  }

  // Solo informativo: si falla no se para el pago.
  const { error: errorBoton } = await supabaseAdmin.from('cobros').update({ boton_pago: metodoPago }).eq('pedido_redsys', cobro.pedido)
  if (errorBoton) console.warn('No se ha anotado el botón de pago:', errorBoton.code)

  // La casilla se anota en el cobro para que el aviso del banco sepa si debe conservar la referencia.
  let recordarTarjeta = guardarTarjeta === true && metodoPago === 'tarjeta' && !tarjetaGuardada
  if (recordarTarjeta) {
    const { error } = await supabaseAdmin.from('cobros').update({ guardar_tarjeta: true }).eq('pedido_redsys', cobro.pedido)
    if (error) {
      console.warn('No se puede guardar la tarjeta:', error.code)
      recordarTarjeta = false
    }
  }

  const sitio = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ruleafit.com').replace(/\/$/, '')
  const formulario = crearPeticionPago(cfg, {
    pedido: cobro.pedido,
    importeCentimos: cobro.importe_centimos,
    urlNotificacion: urlAvisoBanco(sitio),
    urlOk: urlRetorno(sitio, esBono ? '/mis-reservas?pestana=bonos&pago=ok' : '/pagos/ok', enApp === true),
    urlKo: urlRetorno(sitio, '/pagos/ko', enApp === true),
    metodo: metodoPago,
    recordarTarjeta,
    tarjetaGuardada,
  })

  return NextResponse.json(formulario)
}
