'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { formatearEuros } from '../../lib/pagos/dinero.ts'
import { ESTADOS_SOLICITUD, errorLegible, estadoSolicitud, fechaHoraEspana } from '../../lib/bonosEfectivo'
import AsignarBono from './AsignarBono'
import ConfirmarCobro from './ConfirmarCobro'

function Solicitud({ s, onHecho }) {
  const [confirmando, setConfirmando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')
  const estado = estadoSolicitud(s)

  async function llamar(funcion, parametros) {
    setTrabajando(true)
    setError('')
    const { data, error: fallo } = await supabase.rpc(funcion, parametros)
    setTrabajando(false)
    if (fallo) return setError(errorLegible(fallo))
    if (!data.ok) setError('La solicitud ha caducado: ya no se puede gestionar.')
    setConfirmando(false)
    onHecho()
  }

  function rechazar() {
    if (window.confirm(`¿Rechazar la solicitud de @${s.cliente}? No se activará el bono.`)) llamar('rechazar_solicitud_bono', { p_id: s.id })
  }

  return (
    <li className="rounded-lg border border-[#E2E6CF] p-3">
      <p className="text-sm font-bold text-[#1F2400]">@{s.cliente}</p>
      <p className="text-sm text-[#1F2400]">{s.bono_nombre} · {formatearEuros(s.precio_centimos)}</p>
      <p className="text-xs text-[#6B7355]">
        {s.origen === 'asignacion' ? 'Asignado por ti' : 'Solicitado'} el {fechaHoraEspana(s.creada_en)}
        {s.caduca_en && estado === 'pendiente' ? ` · caduca el ${fechaHoraEspana(s.caduca_en)}` : ''}
        {estado !== 'pendiente' ? ` · ${ESTADOS_SOLICITUD[estado]}` : ' · Pendiente'}
      </p>

      {estado === 'pendiente' && !confirmando && (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <button type="button" disabled={trabajando} onClick={() => setConfirmando(true)} className="corte-btn bg-[#B5E600] px-4 py-2.5 text-sm font-bold text-[#1F2400] hover:bg-[#a3d100]">
            Confirmar cobro y activar
          </button>
          <button type="button" disabled={trabajando} onClick={rechazar} className="corte-btn border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
            Rechazar solicitud
          </button>
        </div>
      )}
      {estado === 'pendiente' && confirmando && (
        <div className="mt-2">
          <ConfirmarCobro
            boton="Confirmar cobro y activar bono"
            trabajando={trabajando}
            onConfirmar={() => llamar('confirmar_cobro_bono_efectivo', { p_id: s.id, p_he_cobrado: true })}
            onVolver={() => setConfirmando(false)}
          >
            <p>Cliente: <strong>@{s.cliente}</strong></p>
            <p>Bono: <strong>{s.bono_nombre}</strong></p>
            <p>Precio: <strong>{formatearEuros(s.precio_centimos)}</strong></p>
            <p>Sesiones incluidas: <strong>{s.sesiones ?? 'ilimitadas'}</strong></p>
          </ConfirmarCobro>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </li>
  )
}

// «Solicitudes» y «Asignar bono» dentro de cada bono publicado (Mis sesiones publicadas → Bonos).
export default function EfectivoOrganizador({ bono, operaciones, abrirSolicitudes, onHecho }) {
  const [panel, setPanel] = useState(abrirSolicitudes ? 'solicitudes' : null)
  const mias = operaciones.filter((s) => s.bono_id === bono.bono_id)
  const pendientes = mias.filter((s) => estadoSolicitud(s) === 'pendiente')
  const historial = mias.filter((s) => estadoSolicitud(s) !== 'pendiente')
  const sePuedeAsignar = bono.activo && Number(bono.precio) > 0
  const pestana = (activa) =>
    `corte-btn border px-3 py-2.5 text-sm font-bold text-[#1F2400] ${activa ? 'border-[#B5E600] bg-[#EDF5C9]' : 'border-[#E2E6CF] hover:border-[#B5E600]'}`

  if (!sePuedeAsignar && mias.length === 0) return null

  return (
    <div className="mt-4 border-t border-[#E2E6CF] pt-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={panel === 'solicitudes'} onClick={() => setPanel(panel === 'solicitudes' ? null : 'solicitudes')} className={pestana(panel === 'solicitudes')}>
          Solicitudes{pendientes.length > 0 && <span className="ml-1 rounded-full bg-amber-200 px-2 py-0.5 text-xs">{pendientes.length} {pendientes.length === 1 ? 'pendiente' : 'pendientes'}</span>}
        </button>
        {sePuedeAsignar && (
          <button type="button" aria-expanded={panel === 'asignar'} onClick={() => setPanel(panel === 'asignar' ? null : 'asignar')} className={pestana(panel === 'asignar')}>
            Asignar bono
          </button>
        )}
      </div>

      {panel === 'asignar' && <AsignarBono bono={bono} onHecho={onHecho} onCerrar={() => setPanel(null)} />}

      {panel === 'solicitudes' && (
        <div className="mt-3 flex flex-col gap-3">
          {pendientes.length === 0
            ? <p className="text-sm text-[#6B7355]">No hay solicitudes pendientes.</p>
            : <ul className="flex flex-col gap-2">{pendientes.map((s) => <Solicitud key={s.id} s={s} onHecho={onHecho} />)}</ul>}
          {historial.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm font-semibold text-[#3D4A00]">Historial ({historial.length})</summary>
              <ul className="mt-2 flex flex-col gap-2">{historial.map((s) => <Solicitud key={s.id} s={s} onHecho={onHecho} />)}</ul>
            </details>
          )}
        </div>
      )}
    </div>
  )
}
