'use client'

import { useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import TituloBloque from '../publicar/TituloBloque'
import { IMAGEN_POR_CATEGORIA, IMAGEN_POR_DEFECTO } from '../../lib/imagenesCategoria'
import { ayudaClass, tarjetaClass } from './constantes'

const botonSecundario =
  'inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E6CF] bg-white px-4 text-sm font-semibold text-[#3D4A00] transition-colors hover:bg-[#F4F7E4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5E600] disabled:opacity-60'

// Foto propia de la sesión al editar. `foto` = { vista, quitar, procesando, error, elegir(archivo), quitarFoto(), deshacer() }.
// El alcance (solo esta / esta y siguientes / toda la serie) es el que se elija arriba en las sesiones de una serie.
export default function BloqueFotoEditar({ clase, foto, esDeSerie }) {
  const entrada = useRef(null)
  const categoria = IMAGEN_POR_CATEGORIA[clase.categoria] || IMAGEN_POR_DEFECTO
  const propiaActual = clase.foto_url || null
  const mostrada = foto.vista || (foto.quitar ? null : propiaActual)
  const hayPropia = !!mostrada
  const enRevision = !!clase.foto_oculta && !foto.vista && !foto.quitar
  const cambiada = !!foto.vista || foto.quitar

  return (
    <div className={tarjetaClass}>
      <TituloBloque Icono={ImagePlus}>Foto de la sesión</TituloBloque>

      <div className="relative h-44 w-full overflow-hidden rounded-lg bg-[#F4F7E4] sm:h-52">
        <img src={mostrada || categoria} alt="" className="h-full w-full object-cover" />
        {!hayPropia && (
          <span className="absolute bottom-2 left-2 rounded bg-black/55 px-2 py-1 text-xs font-medium text-white">
            Foto de la categoría (la general)
          </span>
        )}
      </div>

      {enRevision && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Tu foto está en revisión por denuncias: mientras tanto se muestra la de la categoría. Si la cambias por otra, se
          vuelve a mostrar de inmediato.
        </p>
      )}

      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          foto.elegir(archivo)
        }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => entrada.current?.click()} disabled={foto.procesando} className={botonSecundario}>
          {foto.procesando ? 'Preparando…' : hayPropia ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {hayPropia && (
          <button type="button" onClick={foto.quitarFoto} className={botonSecundario}>
            Quitar foto
          </button>
        )}
        {cambiada && (
          <button type="button" onClick={foto.deshacer} className={botonSecundario}>
            Deshacer
          </button>
        )}
      </div>

      {foto.error && <p className="mt-2 text-sm text-red-700">{foto.error}</p>}
      <p className={ayudaClass}>
        {esDeSerie
          ? 'El cambio de foto se aplica a las sesiones que elijas arriba (solo esta, esta y las siguientes, o toda la serie futura).'
          : 'Si quitas la foto, se usará la de la categoría.'}{' '}
        Sube solo fotos tuyas y sin contenido inadecuado: se pueden denunciar y retirar.
      </p>
    </div>
  )
}
