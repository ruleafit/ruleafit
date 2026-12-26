import { NextResponse } from 'next/server'
import { supabaseAdmin } from '../../../../lib/supabaseAdmin'
import { cronAutorizado } from '../../../../lib/secretoCron'
import { avisarAdmin, TABLAS } from '../../../../lib/verificaciones/aviso'
import { ejecutarAnalisis } from '../../../../lib/verificaciones/analisis'

// Red de seguridad que llama el cron. Recoge las solicitudes pendientes de las
// que nunca salió el aviso (el usuario cerró la página, se cortó la conexión o
// el análisis superó el tiempo): las vuelve a analizar UNA vez y, si siguen sin
// resolverse, avisa al administrador (con lo que no se repite).
export const maxDuration = 60

const ESPERA_MINUTOS = 10
const ANALISIS_POR_LLAMADA = 1 // el OCR puede tardar hasta ~30 s
const AVISOS_POR_LLAMADA = 20

export async function POST(request) {
  if (!cronAutorizado(request)) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const limite = new Date(Date.now() - ESPERA_MINUTOS * 60_000).toISOString()
  let analizadas = 0
  let avisadas = 0

  for (const tipo of Object.keys(TABLAS)) {
    const { data, error } = await supabaseAdmin
      .from(TABLAS[tipo])
      .select('id, usuario_id, analizado_en')
      .eq('estado', 'pendiente')
      .is('avisado_en', null)
      .lt('created_at', limite)
      .order('created_at', { ascending: true })
      .limit(AVISOS_POR_LLAMADA)
    if (error) {
      console.error('Verificaciones: el barrido no pudo leer.', tipo, error.message)
      continue
    }
    for (const fila of data || []) {
      try {
        let resuelta = false
        // Las titulaciones se revisan siempre a mano: solo se avisa.
        if (tipo !== 'titulacion' && analizadas < ANALISIS_POR_LLAMADA) {
          // Se reclama con el valor anterior de analizado_en: dos barridos a la vez no repiten.
          const reclamo = supabaseAdmin
            .from(TABLAS[tipo])
            .update({ analizado_en: new Date().toISOString() })
            .eq('id', fila.id)
            .eq('estado', 'pendiente')
          const { data: reclamadas } = await (fila.analizado_en
            ? reclamo.eq('analizado_en', fila.analizado_en)
            : reclamo.is('analizado_en', null)
          ).select('*')
          if (!reclamadas?.length) continue
          analizadas++
          resuelta = (await ejecutarAnalisis(tipo, reclamadas[0], fila.usuario_id)).resultado !== 'pendiente'
        }
        if (!resuelta) {
          await avisarAdmin(supabaseAdmin, { tipo, id: fila.id, usuarioId: fila.usuario_id })
          avisadas++
        }
      } catch (e) {
        console.error('Verificaciones: el barrido falló con una solicitud.', e.message)
      }
    }
  }
  return NextResponse.json({ ok: true, analizadas, avisadas })
}
