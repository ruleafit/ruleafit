import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { verificarAdmin } from '../../../../lib/adminAuth'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET = 'fotos-sesiones'

function rutaDeUrl(url) {
  const i = String(url || '').indexOf(`/${BUCKET}/`)
  return i === -1 ? null : url.slice(i + BUCKET.length + 2)
}

// Revisión de la foto denunciada de una sesión (solo administradores). Body: { clase_id, accion }.
//  · «aprobar»: la foto vuelve a verse y queda marcada como revisada (no se vuelve a ocultar por denuncias).
//  · «retirar»: se borra la foto (de esa sesión y de las demás del organizador que usen el mismo archivo);
//    la sesión sigue activa con la foto de su categoría. Si era su favorita, deja de serlo.
export async function POST(request) {
  if (!(await verificarAdmin(request))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  let cuerpo
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ error: 'Cuerpo no válido' }, { status: 400 })
  }
  const { clase_id: claseId, accion } = cuerpo || {}
  if (typeof claseId !== 'string' || !UUID.test(claseId) || !['aprobar', 'retirar'].includes(accion)) {
    return NextResponse.json({ error: 'Datos no válidos' }, { status: 400 })
  }

  const { data: clase } = await supabaseAdmin
    .from('clases')
    .select('id, titulo, trainer_id, foto_url')
    .eq('id', claseId)
    .maybeSingle()
  if (!clase || !clase.foto_url) {
    return NextResponse.json({ error: 'La sesión ya no tiene foto propia' }, { status: 404 })
  }
  const url = clase.foto_url

  if (accion === 'aprobar') {
    const { error } = await supabaseAdmin
      .from('clases')
      .update({ foto_revisada: true, foto_oculta: false })
      .eq('trainer_id', clase.trainer_id)
      .eq('foto_url', url)
    if (error) return NextResponse.json({ error: 'No se pudo aprobar la foto' }, { status: 500 })
    await supabaseAdmin
      .from('denuncias')
      .update({ estado: 'descartada' })
      .eq('tipo', 'foto_sesion')
      .eq('foto_denunciada', url)
      .eq('estado', 'pendiente')
    return NextResponse.json({ ok: true })
  }

  // retirar
  const { error } = await supabaseAdmin
    .from('clases')
    .update({ foto_url: null, foto_oculta: false, foto_revisada: false })
    .eq('trainer_id', clase.trainer_id)
    .eq('foto_url', url)
  if (error) return NextResponse.json({ error: 'No se pudo retirar la foto' }, { status: 500 })

  await supabaseAdmin.from('foto_sesion_favorita').delete().eq('usuario_id', clase.trainer_id).eq('url', url)
  const ruta = rutaDeUrl(url)
  if (ruta) await supabaseAdmin.storage.from(BUCKET).remove([ruta])
  await supabaseAdmin
    .from('denuncias')
    .update({ estado: 'revisada' })
    .eq('tipo', 'foto_sesion')
    .eq('foto_denunciada', url)
    .eq('estado', 'pendiente')

  // Aviso al organizador (campana); no se le dice quién denunció.
  await supabaseAdmin.rpc('generar_notificacion', {
    p_usuario_id: clase.trainer_id,
    p_tipo: 'foto_sesion_retirada',
    p_titulo: 'Hemos retirado la foto de tu sesión',
    p_cuerpo: `La foto de tu sesión «${clase.titulo}» incumplía las normas de Ruleafit y se ha retirado. Tu sesión sigue activa con la foto de su categoría. Puedes subir otra desde «Editar».`,
    p_url: '/mis-clases',
  })

  return NextResponse.json({ ok: true })
}
