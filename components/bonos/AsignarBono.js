'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { formatearEuros } from '../../lib/pagos/dinero.ts'
import { errorLegible, fechaHoraEspana, nombreBono } from '../../lib/bonosEfectivo'
import ConfirmarCobro from './ConfirmarCobro'

// Asignación directa desde un bono publicado: buscar @usuario → confirmar cobro (sql/118).
export default function AsignarBono({ bono, onHecho, onCerrar }) {
  const [texto, setTexto] = useState('')
  const [resultados, setResultados] = useState(null)
  const [elegido, setElegido] = useState(null) // { id, username, operacion }
  const [aviso, setAviso] = useState(null) // respuesta que necesita otra decisión
  const [trabajando, setTrabajando] = useState(false)
  const [error, setError] = useState('')
  const [hecho, setHecho] = useState('')
  const nombre = nombreBono(bono.numero_sesiones)
  const precio = formatearEuros(Math.round(Number(bono.precio) * 100))
  const buscado = texto.trim().replace(/^@/, '')

  useEffect(() => {
    if (buscado.length < 3) return
    let vigente = true
    const espera = setTimeout(async () => {
      const { data, error: fallo } = await supabase.rpc('buscar_usuarios_para_bono', { p_bono_id: bono.bono_id, p_texto: buscado })
      if (!vigente) return
      setError(fallo ? errorLegible(fallo) : '')
      setResultados(data || [])
    }, 300)
    return () => { vigente = false; clearTimeout(espera) }
  }, [buscado, bono.bono_id])

  async function asignar(repetir) {
    setTrabajando(true)
    setError('')
    const { data, error: fallo } = await supabase.rpc('asignar_bono_efectivo', {
      p_bono_id: bono.bono_id, p_cliente_id: elegido.id, p_he_cobrado: true, p_operacion: elegido.operacion, p_repetir: repetir,
    })
    setTrabajando(false)
    if (fallo) return setError(errorLegible(fallo))
    if (!data.ok) return setAviso(data)
    terminar(`Bono activado para @${elegido.username}.`)
  }

  async function confirmarPendiente() {
    setTrabajando(true)
    setError('')
    const { data, error: fallo } = await supabase.rpc('confirmar_cobro_bono_efectivo', { p_id: aviso.id, p_he_cobrado: true })
    setTrabajando(false)
    if (fallo) return setError(errorLegible(fallo))
    if (!data.ok) { setAviso(null); return setError('La solicitud ha caducado. Puedes asignar el bono de nuevo.') }
    terminar(`Solicitud confirmada. Bono activado para @${elegido.username}.`)
  }

  function terminar(mensaje) {
    setHecho(mensaje)
    setElegido(null)
    setAviso(null)
    setTexto('')
    setResultados(null)
    onHecho()
  }

  function volver() {
    setElegido(null)
    setAviso(null)
    setError('')
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      {hecho && <p role="status" className="rounded-lg border border-[#B5E600] bg-[#EDF5C9] px-3 py-2 text-sm font-medium text-[#1F2400]">{hecho}</p>}

      {!elegido && (
        <>
          <label className="block text-sm font-medium text-[#1F2400]">
            Busca al cliente por su @usuario
            <input
              type="text"
              value={texto}
              onChange={(e) => { setTexto(e.target.value); setResultados(null); setHecho('') }}
              placeholder="@usuario"
              autoCapitalize="none"
              autoCorrect="off"
              maxLength={21}
              className="mt-1 block w-full rounded-lg border border-[#E2E6CF] bg-white px-3 py-2.5 text-base text-[#1F2400] focus:border-[#B5E600] focus:outline-none focus:ring-2 focus:ring-[#B5E600]"
            />
          </label>
          {buscado.length > 0 && buscado.length < 3 && <p className="text-xs text-[#6B7355]">Escribe al menos 3 caracteres.</p>}
          {buscado.length >= 3 && resultados?.length === 0 && <p className="text-xs text-[#6B7355]">No hay ningún usuario registrado que empiece así.</p>}
          {buscado.length >= 3 && resultados?.length > 0 && (
            <ul className="divide-y divide-[#E2E6CF] overflow-hidden rounded-lg border border-[#E2E6CF]">
              {resultados.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => { setElegido({ id: u.id, username: u.username, operacion: crypto.randomUUID() }); setError('') }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold text-[#1F2400] hover:bg-[#EDF5C9]"
                  >
                    {u.foto_url
                      ? <img src={u.foto_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                      : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF5C9] text-xs uppercase">{u.username[0]}</span>}
                    @{u.username}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={onCerrar} className="self-start text-sm font-semibold text-[#6B7355]">Cerrar</button>
        </>
      )}

      {elegido && !aviso && (
        <ConfirmarCobro boton="Confirmar cobro y asignar bono" trabajando={trabajando} onConfirmar={() => asignar(false)} onVolver={volver}>
          Vas a asignar el bono <strong>{nombre}</strong> de <strong>{precio}</strong> a <strong>@{elegido.username}</strong>.
        </ConfirmarCobro>
      )}

      {elegido && aviso?.resultado === 'solicitud_pendiente' && (
        <ConfirmarCobro boton="Confirmar cobro y activar" trabajando={trabajando} onConfirmar={confirmarPendiente} onVolver={volver}>
          <p className="font-bold">Este cliente ya tiene una solicitud pendiente de este bono. Puedes confirmar su pago directamente.</p>
          <p className="mt-1">
            @{elegido.username} · {nombreBono(aviso.sesiones)} · {formatearEuros(aviso.precio_centimos)} · caduca el {fechaHoraEspana(aviso.caduca_en)}
          </p>
        </ConfirmarCobro>
      )}

      {elegido && aviso?.resultado === 'ya_tiene_activo' && (
        <ConfirmarCobro boton="Sí, es otra compra: asignar" trabajando={trabajando} onConfirmar={() => asignar(true)} onVolver={volver}>
          <p className="font-bold">@{elegido.username} ya tiene este bono con sesiones disponibles.</p>
          <p className="mt-1">Asigna otro solo si te lo ha pagado de nuevo.</p>
        </ConfirmarCobro>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
