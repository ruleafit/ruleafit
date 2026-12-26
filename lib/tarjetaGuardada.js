import { supabase } from './supabaseClient'

async function pedir(metodo) {
  const { data } = await supabase.auth.getSession()
  const respuesta = await fetch('/api/payments/tarjeta', {
    method: metodo,
    headers: { Authorization: `Bearer ${data.session?.access_token || ''}` },
  }).catch(() => null)
  return respuesta?.ok ? respuesta.json() : null
}

export const leerTarjetaGuardada = () => pedir('GET')
export const borrarTarjetaGuardada = () => pedir('DELETE')

export function nombreTarjeta(tarjeta) {
  const final = tarjeta.ultimos4 ? ` acabada en ${tarjeta.ultimos4}` : ' guardada'
  return `Tarjeta${final}${tarjeta.caducidad ? ` (caduca ${tarjeta.caducidad})` : ''}`
}
