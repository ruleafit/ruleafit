import { supabase } from './supabaseClient'
import { abrirPagoEnApp, esApp } from './nativo'

// Envía el navegador a la pasarela del banco con el formulario firmado.
export function enviarFormulario(url, campos) {
  const formulario = document.createElement('form')
  formulario.method = 'POST'
  formulario.action = url
  for (const [nombre, valor] of Object.entries(campos)) {
    const campo = document.createElement('input')
    campo.type = 'hidden'
    campo.name = nombre
    campo.value = valor
    formulario.appendChild(campo)
  }
  document.body.appendChild(formulario)
  formulario.submit()
}

// En la app se paga en su navegador; en la web, en la misma pestaña.
export function enviarAlBanco(url, campos) {
  if (!abrirPagoEnApp(url, campos)) enviarFormulario(url, campos)
}

// Pide al servidor el formulario firmado y envía el navegador a la pasarela del banco.
// Devuelve un mensaje de error, o null si ya se está redirigiendo.
export async function iniciarPago(ruta, cuerpo) {
  const { data: sesion } = await supabase.auth.getSession()
  const respuesta = await fetch(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion.session?.access_token || ''}` },
    body: JSON.stringify({ ...cuerpo, enApp: esApp() }),
  }).catch(() => null)
  const datos = respuesta ? await respuesta.json().catch(() => ({})) : {}
  if (!respuesta || !respuesta.ok || !datos.url || !datos.campos) {
    return datos.error || 'No se ha podido iniciar el pago. Inténtalo de nuevo.'
  }
  enviarAlBanco(datos.url, datos.campos)
  return null
}
