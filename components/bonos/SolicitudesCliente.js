'use client'

import { useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabaseClient'
import { formatearEuros } from '../../lib/pagos/dinero.ts'
import { ESTADOS_SOLICITUD, errorLegible, estadoSolicitud, fechaHoraEspana, textoPendiente } from '../../lib/bonosEfectivo'

// Solicitudes de bonos en efectivo dentro de Mis reservas → Bonos. No son saldo: no se pueden usar.
function Solicitud({ s, onHecho }) {
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')
  const estado = estadoSolicitud(s)
  const pendiente = estado === 'pendiente'

  async function llamar(funcion, parametros) {
    setTrabajando(true)
    setError('')
    const { error: fallo } = await supabase.rpc(funcion, parametros)
    setTrabajando(false)
    if (fallo) setError(errorLegible(fallo))
    else onHecho()
  }

  return (
    <div className={`corte-card border p-4 ${pendiente ? 'border-amber-300 bg-amber-50' : 'border-[#E2E6CF] bg-white'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm text-[#6B7355]">
            Bono de{' '}
            {s.organizador
              ? <Link href={`/entrenador/${s.organizador}`} className="font-semibold text-[#3D4A00] hover:underline">@{s.organizador}</Link>
              : 'una cuenta eliminada'}
          </p>
          <h3 className="text-base font-bold text-[#1F2400]">{s.bono_nombre}</h3>
          {s.bono_descripcion && <p className="text-sm text-[#1F2400]">{s.bono_descripcion}</p>}
          <p className="mt-1 text-sm text-[#6B7355]">{formatearEuros(s.precio_centimos)} · Pago en efectivo</p>
        </div>
        <span className="shrink-0 corte-tag border border-[#E2E6CF] bg-white px-2.5 py-1 text-xs font-semibold text-[#1F2400]">
          {ESTADOS_SOLICITUD[estado]}
        </span>
      </div>
      {pendiente
        ? <p className="mt-2 text-sm text-[#1F2400]">{textoPendiente(s.caduca_en)}</p>
        : <p className="mt-2 text-xs text-[#6B7355]">Solicitado el {fechaHoraEspana(s.creada_en)}.</p>}
      {pendiente && (
        <button
          type="button"
          disabled={trabajando}
          onClick={() => window.confirm('¿Cancelar esta solicitud?') && llamar('cancelar_solicitud_bono', { p_id: s.id })}
          className="mt-3 corte-tag border border-red-300 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Cancelar solicitud
        </button>
      )}
      {!pendiente && s.disponible && (
        <button
          type="button"
          disabled={trabajando}
          onClick={() => window.confirm(`¿Solicitar de nuevo «${s.bono_nombre}» para pagarlo en efectivo?`) && llamar('solicitar_bono_efectivo', { p_bono_id: s.bono_id })}
          className="mt-3 corte-tag border border-[#B5E600] bg-white px-3 py-1.5 text-xs font-bold text-[#1F2400] hover:bg-[#EDF5C9] disabled:opacity-50"
        >
          Solicitar de nuevo
        </button>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export default function SolicitudesCliente({ solicitudes, onHecho }) {
  const pendientes = solicitudes.filter((s) => estadoSolicitud(s) === 'pendiente')
  const anteriores = solicitudes.filter((s) => estadoSolicitud(s) !== 'pendiente')
  return (
    <>
      {pendientes.map((s) => <Solicitud key={s.id} s={s} onHecho={onHecho} />)}
      {anteriores.length > 0 && (
        <details className="corte-card border border-[#E2E6CF] bg-white p-3">
          <summary className="cursor-pointer text-sm font-semibold text-[#3D4A00]">
            Solicitudes no activadas ({anteriores.length})
          </summary>
          <div className="mt-3 flex flex-col gap-3">
            {anteriores.map((s) => <Solicitud key={s.id} s={s} onHecho={onHecho} />)}
          </div>
        </details>
      )}
    </>
  )
}
