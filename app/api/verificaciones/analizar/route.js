import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { usuarioDePeticion, UUID } from '../../../../lib/verificaciones/sesion'
import { ejecutarAnalisis } from '../../../../lib/verificaciones/analisis'
import { avisarAdmin, TABLAS } from '../../../../lib/verificaciones/aviso'

export const maxDuration = 60

// Comprobación automática de una solicitud propia: { tipo, id, nombre?, numero? }.
// El nombre y el número solo se usan para comparar: no se guardan.
export async function POST(request) {
  const sesion = await usuarioDePeticion(request)
  if (!sesion) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const cuerpo = (await request.json().catch(() => null)) || {}
  const { tipo, id } = cuerpo
  if (!['identidad', 'centro'].includes(tipo) || typeof id !== 'string' || !UUID.test(id)) {
    return NextResponse.json({ error: 'Datos no válidos' }, { status: 400 })
  }
  const usuarioId = sesion.usuario.id

  // Un solo análisis por solicitud.
  const { data: filas, error } = await supabaseAdmin
    .from(TABLAS[tipo])
    .update({ analizado_en: new Date().toISOString() })
    .eq('id', id)
    .eq('usuario_id', usuarioId)
    .eq('estado', 'pendiente')
    .is('analizado_en', null)
    .select('*')
  if (error) return NextResponse.json({ error: 'No se pudo comprobar' }, { status: 500 })
  if (!filas?.length) return NextResponse.json({ resultado: 'pendiente' })

  const hecho = await ejecutarAnalisis(tipo, filas[0], usuarioId, cuerpo)
  if (hecho.resultado !== 'pendiente') return NextResponse.json(hecho)
  await avisarAdmin(supabaseAdmin, { tipo, id, usuarioId }).catch((e) =>
    console.error('Verificaciones: no se pudo avisar.', e.message)
  )
  return NextResponse.json({ resultado: 'pendiente' })
}
