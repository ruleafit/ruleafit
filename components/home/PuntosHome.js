'use client'

import RevelarAlLlegar from '../RevelarAlLlegar'
import { PUNTOS } from './constantes'

// Puntos con iconos (unificados, ya no cambian según rol).
export default function PuntosHome() {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-12 sm:py-24">
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-10">
        {PUNTOS.map(({ texto, Icono }, indice) => (
          <RevelarAlLlegar key={texto} delayMs={indice * 100} className="flex flex-col items-center gap-3 text-center sm:gap-4">
            <div className="flex h-14 w-14 items-center sm:h-16 sm:w-16 justify-center rounded-full bg-[#EDF5C9]">
              <Icono className="h-7 w-7 text-[#3D4A00] sm:h-8 sm:w-8" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-semibold text-[#1F2400] sm:text-base">{texto}</p>
          </RevelarAlLlegar>
        ))}
      </div>
    </section>
  )
}
