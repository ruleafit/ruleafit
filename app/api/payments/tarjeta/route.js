import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { caducidadLegible, tarjetaCaducada } from '../../../../lib/pagos/tarjetaGuardada.ts'

const SIN_CACHE = { 'Cache-Control': 'no-store' }

async function usuarioDe(request) {
  const cabecera = request.headers.get('authorization') || ''
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7).trim() : ''
  if (!token) return null
  const { data, error } = await supabaseAdmin.auth.getUser(token)
  return error ? null : data?.user || null
}

// La tarjeta guardada de quien pregunta. La referencia del banco nunca sale del servidor.
export async function GET(request) {
  const usuario = await usuarioDe(request)
  if (!usuario) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data, error } = await supabaseAdmin
    .from('tarjetas_guardadas')
    .select('ultimos4, caducidad')
    .eq('usuario_id', usuario.id)
    .maybeSingle()
  // Sin sql/123 la tabla no existe: se sigue pagando como siempre.
  if (error) return NextResponse.json({ disponible: false, tarjeta: null }, { headers: SIN_CACHE })
  const tarjeta =
    data && !tarjetaCaducada(data.caducidad) ? { ultimos4: data.ultimos4, caducidad: caducidadLegible(data.caducidad) } : null
  return NextResponse.json({ disponible: true, tarjeta }, { headers: SIN_CACHE })
}

export async function DELETE(request) {
  const usuario = await usuarioDe(request)
  if (!usuario) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { error } = await supabaseAdmin.from('tarjetas_guardadas').delete().eq('usuario_id', usuario.id)
  if (error) return NextResponse.json({ error: 'No se ha podido borrar la tarjeta.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
