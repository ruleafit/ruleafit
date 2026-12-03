'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabaseClient'
import { formatearEuros } from '../../lib/pagos/dinero.ts'
import { errorLegible, textoPendiente } from '../../lib/bonosEfectivo'

const boton = 'corte-btn bg-[#B5E600] px-4 py-2 text-sm font-bold text-[#1F2400] hover:bg-[#a3d100] disabled:opacity-60'

// «Pagar en efectivo» en el perfil de quien organiza: solo registra una solicitud (sql/118).
export default function SolicitarEfectivo({ bono }) {
  const [abierto, setAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [hecha, setHecha] = useState(null)
  const [error, setError] = useState('')

  async function solicitar() {
    setEnviando(true)
    setError('')
    const { data, error: fallo } = await supabase.rpc('solicitar_bono_efectivo', { p_bono_id: bono.id })
    setEnviando(false)
    if (fallo) setError(errorLegible(fallo))
    else setHecha(data)
  }

  if (hecha) {
    return (
      <div role="status" className="w-full rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-[#1F2400] sm:basis-full">
        <p className="font-bold">
          {hecha.resultado === 'ya_pendiente' ? 'Ya tenías esta solicitud pendiente.' : 'Solicitud enviada. El bono todavía no está activo.'}
        </p>
        <p className="mt-1">{textoPendiente(hecha.caduca_en)}</p>
        <Link href="/mis-reservas?pestana=bonos" className="mt-2 inline-block font-semibold underline">Verla en Mis reservas</Link>
      </div>
    )
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="shrink-0 corte-btn border border-[#B5E600] bg-white px-4 py-2 text-sm font-bold text-[#1F2400] hover:bg-[#EDF5C9]">
        Pagar en efectivo
      </button>
    )
  }

  return (
    <div className="w-full corte-card border border-[#B5E600] bg-[#FBFAF3] p-4 sm:basis-full">
      <p className="text-sm font-bold text-[#1F2400]">Solicitar y pagar en efectivo: {formatearEuros(Math.round(Number(bono.precio) * 100))}</p>
      <p className="mt-1 text-xs text-[#6B7355]">
        Pagas directamente a quien organiza. Podrás usar el bono cuando confirme que ha cobrado. Si no lo confirma en 7 días, la solicitud caduca.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={enviando} onClick={solicitar} className={boton}>
          {enviando ? 'Enviando...' : 'Enviar solicitud'}
        </button>
        <button type="button" disabled={enviando} onClick={() => setAbierto(false)} className="px-3 py-2 text-sm font-semibold text-[#6B7355]">
          Volver
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
