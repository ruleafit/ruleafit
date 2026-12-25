import { enlaceVolverApp, esDestinoValido } from '../../../lib/pagos/retornoApp.ts'

export const metadata = {
  title: 'Volver a la app · Ruleafit',
  robots: { index: false },
}

// El banco devuelve aquí (en el navegador de la app de iPhone) tras pagar. No confirma nada: eso lo hace el
// aviso del banco al servidor.
export default async function PagoAppPage({ searchParams }) {
  const { destino: pedido } = await searchParams
  const destino = esDestinoValido(pedido) ? pedido : '/pagos/ko'
  const fallo = destino.endsWith('ko')

  return (
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="mb-3 text-2xl font-bold text-black">{fallo ? 'El pago no se ha completado' : 'Pago recibido'}</h1>
      <p className="mb-8 leading-relaxed text-zinc-700">
        {fallo ? 'No se ha hecho ningún cargo.' : 'Estamos confirmando tu pago con el banco.'}
      </p>
      <a href={enlaceVolverApp(destino)} className="inline-block rounded-full bg-[#B5E600] px-6 py-3 font-semibold text-black">
        Volver a la app
      </a>
    </main>
  )
}
