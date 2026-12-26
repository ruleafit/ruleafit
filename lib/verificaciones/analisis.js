// Solo servidor. Análisis automático de una solicitud de verificación.
import { supabaseAdmin } from '../supabaseAdmin'
import { BUCKET_IDENTIDAD } from './reglas'
import { leerIdentidad, leerTexto } from './leer'
import { decidirIdentidad, decidirCentro, nucleoRazonSocial } from './decidir'
import { normalizar } from './documentos'
import { huellaDocumento } from './huella'
import { TABLAS } from './aviso'
import { purgarArchivos } from './purga'

const PEDIR_REVISION = ' Puedes corregirlo y volver a enviarlo, o pedir revisión manual.'

async function descargar(ruta) {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET_IDENTIDAD).download(ruta)
  if (error) throw new Error(error.message)
  return Buffer.from(await data.arrayBuffer())
}

async function datosFiscales(usuarioId) {
  const { data, error } = await supabaseAdmin
    .from('perfiles_fiscales')
    .select('tipo, nombre_fiscal, nif')
    .eq('usuario_id', usuarioId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

// Si hay perfil fiscal de persona, manda sobre lo escrito en el formulario.
async function analizarIdentidad(fila, usuarioId, declarado) {
  const fiscal = await datosFiscales(usuarioId)
  const persona = fiscal && fiscal.tipo !== 'sociedad' ? fiscal : null
  const nombre = persona?.nombre_fiscal || String(declarado.nombre || '').slice(0, 200)
  const numero = persona?.nif || String(declarado.numero || '').slice(0, 30)
  const pasaporte = fila.tipo_documento === 'PASAPORTE'

  const [primera, segunda] = await Promise.all([
    descargar(fila.ruta_anverso),
    fila.ruta_reverso ? descargar(fila.ruta_reverso) : null,
  ])
  // La MRZ está en la página de datos del pasaporte y en el reverso del DNI/NIE.
  const textos = await leerIdentidad(
    pasaporte ? { caraMrz: primera } : { caraMrz: segunda, anverso: primera }
  )
  return {
    ...decidirIdentidad({ tipo: fila.tipo_documento, ...textos, nombre, numero }),
    coincideFiscal: persona ? 'coincide' : 'sin_perfil_fiscal',
  }
}

async function analizarCentro(fila, usuarioId) {
  const fiscal = await datosFiscales(usuarioId)
  if (fiscal?.tipo === 'sociedad') {
    if (normalizar(fiscal.nif) !== fila.cif) {
      return { decision: 'rechazar', motivo: 'El CIF no coincide con el de tu perfil fiscal.' }
    }
    if (nucleoRazonSocial(fiscal.nombre_fiscal).join('') !== nucleoRazonSocial(fila.razon_social).join('')) {
      return { decision: 'manual', motivo: 'La razón social no coincide con el perfil fiscal.' }
    }
  }
  const texto = await leerTexto(await descargar(fila.ruta))
  return decidirCentro({ texto, razonSocial: fila.razon_social, cif: fila.cif })
}

// Guarda la decisión automática. Devuelve false si debe revisarla una persona.
async function aplicar(tipo, id, resultado) {
  const aprobar = resultado.decision === 'aprobar'
  const comunes = {
    p_id: id,
    p_decision: resultado.decision,
    p_motivo: aprobar ? null : resultado.motivo + PEDIR_REVISION,
    p_admin: null,
  }
  if (tipo === 'identidad' && aprobar) {
    const { error } = await supabaseAdmin
      .from(TABLAS.identidad)
      .update({ documento_hash: huellaDocumento(resultado.numero) })
      .eq('id', id)
    if (error) throw new Error(error.message)
  }
  const { error } =
    tipo === 'identidad'
      ? await supabaseAdmin.rpc('resolver_verificacion_identidad', {
          ...comunes,
          p_coincide_fiscal: resultado.coincideFiscal || null,
        })
      : await supabaseAdmin.rpc('resolver_verificacion_centro', comunes)
  // 23505: ese documento o CIF ya verifica otra cuenta.
  if (error?.code === '23505') return false
  if (error) throw new Error(error.message)
  await supabaseAdmin.from(TABLAS[tipo]).update({ metodo: 'automatico' }).eq('id', id)
  return true
}

// Analiza una solicitud ya reclamada (analizado_en puesto). Devuelve
// { resultado: 'aprobada' | 'rechazada' | 'pendiente', motivo }. Nunca lanza.
export async function ejecutarAnalisis(tipo, fila, usuarioId, declarado = {}) {
  try {
    const resultado =
      tipo === 'identidad' ? await analizarIdentidad(fila, usuarioId, declarado) : await analizarCentro(fila, usuarioId)
    if (resultado.decision !== 'manual' && (await aplicar(tipo, fila.id, resultado))) {
      await purgarArchivos(supabaseAdmin, { incluirHuerfanos: false }).catch((e) =>
        console.error('Verificaciones: limpieza fallida.', e.message)
      )
      return {
        resultado: resultado.decision === 'aprobar' ? 'aprobada' : 'rechazada',
        motivo: resultado.decision === 'aprobar' ? null : resultado.motivo,
      }
    }
  } catch (fallo) {
    console.error('Verificaciones: la comprobación automática ha fallado.', fallo.message)
  }
  return { resultado: 'pendiente', motivo: null }
}
