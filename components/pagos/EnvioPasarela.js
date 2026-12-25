'use client'

import { useEffect, useState } from 'react'
import { enviarFormulario } from '../../lib/iniciarPago'
import { leerEnvio } from '../../lib/pagos/retornoApp.ts'

export default function EnvioPasarela({ codigoComercio }) {
  const [error, setError] = useState(false)

  useEffect(() => {
    const envio = leerEnvio(window.location.hash, codigoComercio)
    if (envio) enviarFormulario(envio.url, envio.campos)
    else setError(true)
  }, [codigoComercio])

  return (
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <p className="leading-relaxed text-zinc-700">
        {error ? 'No se ha podido abrir el pago. Cierra esta ventana e inténtalo de nuevo.' : 'Abriendo el pago seguro del banco...'}
      </p>
    </main>
  )
}
