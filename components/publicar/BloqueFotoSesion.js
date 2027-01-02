'use client'

import { useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import RevelarAlLlegar from '../RevelarAlLlegar'
import TituloBloque from './TituloBloque'
import { IMAGEN_POR_CATEGORIA, IMAGEN_POR_DEFECTO } from '../../lib/imagenesCategoria'
import { ayudaClass, tarjetaClass } from './constantes'

const botonSecundario =
  'inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E6CF] bg-white px-4 text-sm font-semibold text-[#3D4A00] transition-colors hover:bg-[#F4F7E4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5E600] disabled:opacity-60'

// Foto opcional de la sesión. Sin foto propia se usa la de la categoría elegida.
export default function BloqueFotoSesion({ c }) {
  const f = c.foto
  const entrada = useRef(null)
  const imagenCategoria = IMAGEN_POR_CATEGORIA[c.categoria] || IMAGEN_POR_DEFECTO
  const imagen = f.fotoMostrada || imagenCategoria

  return (
    <RevelarAlLlegar className={tarjetaClass}>
      <TituloBloque Icono={ImagePlus}>Foto de tu sesión</TituloBloque>

      <div className="relative h-44 w-full overflow-hidden rounded-lg bg-[#F4F7E4] sm:h-52">
        <img src={imagen} alt="" className="h-full w-full object-cover" />
        {!f.hayFoto && (
          <span className="absolute bottom-2 left-2 rounded bg-black/55 px-2 py-1 text-xs font-medium text-white">
            Foto de la categoría (la general)
          </span>
        )}
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          e.target.value = ''
          f.elegirArchivo(archivo)
        }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => entrada.current?.click()} disabled={f.procesando} className={botonSecundario}>
          {f.procesando ? 'Preparando…' : f.hayFoto ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {f.hayFoto && (
          <button type="button" onClick={f.quitar} className={botonSecundario}>
            Quitar foto
          </button>
        )}
      </div>

      {f.hayFoto && (
        <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-[#1F2400]">
          <input
            type="checkbox"
            checked={f.usarSiempre}
            onChange={(e) => f.setUsarSiempre(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#B5E600]"
          />
          <span>
            <span className="font-semibold">Usar esta foto siempre</span>
            <span className="block text-xs text-[#6B7355]">
              Saldrá ya puesta cada vez que publiques. Si la cambias por otra, tendrás que volver a marcarlo.
            </span>
          </span>
        </label>
      )}

      {f.error && <p className="mt-2 text-sm text-red-700">{f.error}</p>}
      <p className={ayudaClass}>
        Opcional. Será la foto de tu sesión en el listado, en su ficha y al compartirla. Sube solo fotos tuyas, sin
        menores identificables ni personas que no te hayan dado permiso, y sin contenido sexual, violento o relacionado
        con drogas: se pueden denunciar y retirar.
      </p>
    </RevelarAlLlegar>
  )
}
