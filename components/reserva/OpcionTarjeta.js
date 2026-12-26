'use client'

import { useEffect, useState } from 'react'
import { leerTarjetaGuardada, nombreTarjeta } from '../../lib/tarjetaGuardada'

// Bajo «Forma de pago» con tarjeta: usar la guardada o, si no hay (o se paga con otra), ofrecer guardarla.
// valor = { usarGuardada, guardarTarjeta }. Nada viene marcado para guardar.
export default function OpcionTarjeta({ valor, onCambio }) {
  const [datos, setDatos] = useState(null)

  useEffect(() => {
    let vivo = true
    leerTarjetaGuardada().then((d) => {
      if (!vivo) return
      setDatos(d)
      onCambio({ usarGuardada: !!d?.tarjeta, guardarTarjeta: false })
    })
    return () => {
      vivo = false
    }
  }, [onCambio])

  if (!datos?.disponible) return null
  const fila = 'flex cursor-pointer items-start gap-2 text-sm text-[#1F2400]'

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      {datos.tarjeta && (
        <>
          <label className={fila}>
            <input type="radio" name="tarjeta" checked={valor.usarGuardada} onChange={() => onCambio({ usarGuardada: true, guardarTarjeta: false })} className="mt-1 accent-[#3D4A00]" />
            {nombreTarjeta(datos.tarjeta)}
          </label>
          <label className={fila}>
            <input type="radio" name="tarjeta" checked={!valor.usarGuardada} onChange={() => onCambio({ usarGuardada: false, guardarTarjeta: false })} className="mt-1 accent-[#3D4A00]" />
            Otra tarjeta
          </label>
        </>
      )}
      {!valor.usarGuardada && (
        <label className={fila}>
          <input type="checkbox" checked={valor.guardarTarjeta} onChange={(e) => onCambio({ usarGuardada: false, guardarTarjeta: e.target.checked })} className="mt-1 accent-[#3D4A00]" />
          <span>
            Guardar mi tarjeta para la próxima vez
            <span className="block text-[11px] text-[#6B7355]">La guarda el banco, no Ruleafit. Puedes borrarla en Mi cuenta.</span>
          </span>
        </label>
      )}
    </div>
  )
}
