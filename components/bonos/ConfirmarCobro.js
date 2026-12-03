'use client'

import { useState } from 'react'
import { TEXTO_COBRO } from '../../lib/bonosEfectivo'

// Casilla obligatoria antes de declarar que se ha cobrado fuera de RuleaFit.
export default function ConfirmarCobro({ children, boton, trabajando, onConfirmar, onVolver }) {
  const [cobrado, setCobrado] = useState(false)
  return (
    <div className="corte-card border border-[#B5E600] bg-[#FBFAF3] p-3">
      <div className="text-sm text-[#1F2400]">{children}</div>
      <label className="mt-3 flex items-start gap-2 text-sm font-medium text-[#1F2400]">
        <input type="checkbox" checked={cobrado} onChange={(e) => setCobrado(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B5E600]" />
        {TEXTO_COBRO}
      </label>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={!cobrado || trabajando} onClick={onConfirmar} className="corte-btn bg-[#B5E600] px-4 py-2.5 text-sm font-bold text-[#1F2400] hover:bg-[#a3d100] disabled:cursor-not-allowed disabled:opacity-50">
          {trabajando ? 'Guardando...' : boton}
        </button>
        <button type="button" disabled={trabajando} onClick={onVolver} className="px-3 py-2 text-sm font-semibold text-[#6B7355]">
          Volver
        </button>
      </div>
    </div>
  )
}
