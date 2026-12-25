import EnvioPasarela from '../../../components/pagos/EnvioPasarela'

export const metadata = {
  title: 'Abriendo el pago · Ruleafit',
  robots: { index: false },
}

// Página puente para pagar desde la app de iPhone (ver lib/pagos/retornoApp.ts).
export default function PasarelaPage() {
  return <EnvioPasarela codigoComercio={process.env.REDSYS_MERCHANT_CODE || ''} />
}
