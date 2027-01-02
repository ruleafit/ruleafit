import { supabase } from './supabaseClient'
export { fotoDeClase, fotoPropiaVisible } from './fotoDeClase'

// Subida, borrado y cambio de la foto opcional de una sesión (sql/131).
export const BUCKET_FOTOS_SESION = 'fotos-sesiones'
export const LADO_MAXIMO_FOTO_SESION = 1600
export const MAX_BYTES_FOTO_SESION = 2 * 1024 * 1024
export const TIPOS_FOTO_SESION = ['image/jpeg', 'image/png', 'image/webp']

// Redimensiona (lado largo ≤ 1600 px) y recodifica a JPEG: baja el peso, convierte HEIC/PNG que el
// navegador sepa abrir y elimina los datos ocultos de la foto (ubicación GPS, modelo del móvil…).
export function prepararFotoSesion(archivo) {
  return new Promise((resolve, reject) => {
    if (!archivo || !String(archivo.type || '').startsWith('image/')) {
      reject(new Error('El archivo no es una imagen.'))
      return
    }
    const img = new Image()
    const urlOrigen = URL.createObjectURL(archivo)
    img.onload = () => {
      URL.revokeObjectURL(urlOrigen)
      let { width, height } = img
      const mayor = Math.max(width, height)
      if (mayor > LADO_MAXIMO_FOTO_SESION) {
        const f = LADO_MAXIMO_FOTO_SESION / mayor
        width = Math.round(width * f)
        height = Math.round(height * f)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d').drawImage(img, 0, 0, width, height)
      const intentar = (calidad) =>
        canvas.toBlob((blob) => {
          if (!blob) return reject(new Error('No se pudo procesar la foto.'))
          if (blob.size > MAX_BYTES_FOTO_SESION && calidad > 0.5) return intentar(calidad - 0.15)
          if (blob.size > MAX_BYTES_FOTO_SESION) return reject(new Error('La foto pesa demasiado.'))
          resolve(blob)
        }, 'image/jpeg', calidad)
      intentar(0.82)
    }
    img.onerror = () => {
      URL.revokeObjectURL(urlOrigen)
      reject(new Error('No se pudo abrir la foto. Prueba con una imagen JPG o PNG.'))
    }
    img.src = urlOrigen
  })
}

// Sube un blob ya preparado a la carpeta del usuario y devuelve su URL pública.
export async function subirFotoSesion(blob, usuarioId) {
  const nombre = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}.jpg`
  const ruta = `${usuarioId}/${nombre}`
  const { error } = await supabase.storage
    .from(BUCKET_FOTOS_SESION)
    .upload(ruta, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (error) throw new Error('No se pudo subir la foto. Inténtalo de nuevo.')
  const { data } = supabase.storage.from(BUCKET_FOTOS_SESION).getPublicUrl(ruta)
  return data.publicUrl
}

function rutaDeUrl(url) {
  const marca = `/${BUCKET_FOTOS_SESION}/`
  const i = String(url || '').indexOf(marca)
  return i === -1 ? null : url.slice(i + marca.length)
}

// Borra archivos propios (las RPC devuelven las URLs que se quedan sin ninguna sesión que las use).
export async function borrarArchivosFotoSesion(urls) {
  const rutas = (urls || []).map(rutaDeUrl).filter(Boolean)
  if (rutas.length === 0) return
  await supabase.storage.from(BUCKET_FOTOS_SESION).remove(rutas)
}

// Borra TODAS las fotos de sesión del usuario (al eliminar la cuenta).
export async function borrarCarpetaFotosSesion(usuarioId) {
  const { data } = await supabase.storage.from(BUCKET_FOTOS_SESION).list(usuarioId, { limit: 1000 })
  const rutas = (data || []).map((f) => `${usuarioId}/${f.name}`)
  if (rutas.length > 0) await supabase.storage.from(BUCKET_FOTOS_SESION).remove(rutas)
}

// Cambia la foto de una sesión (alcance: 'solo_esta' | 'esta_y_siguientes' | 'toda_futura'); url null = quitarla.
export async function fijarFotoSesion(claseId, alcance, url) {
  const { data, error } = await supabase.rpc('fijar_foto_sesion', { p_clase_id: claseId, p_alcance: alcance, p_url: url })
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'No se pudo guardar la foto de la sesión.')
  await borrarArchivosFotoSesion(data)
}

export async function leerFotoFavorita(usuarioId) {
  const { data } = await supabase.from('foto_sesion_favorita').select('url').eq('usuario_id', usuarioId).maybeSingle()
  return data?.url || null
}

export async function guardarFotoFavorita(url) {
  const { data, error } = await supabase.rpc('guardar_foto_favorita', { p_url: url })
  if (error) throw new Error('No se pudo guardar la foto favorita.')
  await borrarArchivosFotoSesion(data)
}
