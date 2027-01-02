import { IMAGEN_POR_CATEGORIA, IMAGEN_POR_DEFECTO } from './imagenesCategoria'

// Foto de una sesión (sql/131). Sin foto propia, o si está oculta por denuncias en revisión,
// se usa la de la categoría (la «general»). Módulo sin dependencias de Supabase: lo usan también
// las páginas de servidor (vista previa al compartir).
export function fotoPropiaVisible(clase) {
  return !!(clase?.foto_url && !clase.foto_oculta)
}

export function fotoDeClase(clase) {
  if (fotoPropiaVisible(clase)) return clase.foto_url
  return IMAGEN_POR_CATEGORIA[clase?.categoria] || IMAGEN_POR_DEFECTO
}
