'use client'

import { useEffect, useState } from 'react'
import { borrarTarjetaGuardada, leerTarjetaGuardada, nombreTarjeta } from '../../lib/tarjetaGuardada'

export default function TarjetaCuenta() {
  const [datos, setDatos] = useState(undefined)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    leerTarjetaGuardada().then(setDatos)
  }, [])

  async function borrar() {
    if (!window.confirm('¿Borrar tu tarjeta guardada? La próxima vez tendrás que escribirla.')) return
    setBorrando(true)
    setError('')
    if (await borrarTarjetaGuardada()) setDatos({ disponible: true, tarjeta: null })
    else setError('No se ha podido borrar. Inténtalo de nuevo.')
    setBorrando(false)
  }

  if (datos === undefined) return <p className="text-sm text-[#6B7355]">Cargando...</p>
  if (!datos?.tarjeta) {
    return <p className="text-sm text-[#6B7355]">No tienes ninguna tarjeta guardada. Puedes guardarla al pagar una sesión con tarjeta.</p>
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold text-[#1F2400]">{nombreTarjeta(datos.tarjeta)}</p>
      <button type="button" onClick={borrar} disabled={borrando} className="corte-btn border border-[#3D4A00]/30 bg-white px-4 py-2 text-sm font-bold text-[#3D4A00] disabled:opacity-60">
        {borrando ? 'Borrando...' : 'Borrar tarjeta'}
      </button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </div>
  )
}
