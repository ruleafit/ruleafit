import assert from 'node:assert/strict'
import { test } from 'node:test'
import { codificarEnvio, destinoDeEnlaceApp, enlaceVolverApp, leerEnvio, urlRetorno } from './retornoApp.ts'
import { crearPeticionPago } from './redsys.ts'

const cfg = {
  codigoComercio: '999008881',
  terminal: '1',
  claveSecreta: Buffer.alloc(24, 7).toString('base64'),
  urlPasarela: 'https://sis-t.redsys.es:25443/sis/realizarPago',
}
const form = crearPeticionPago(cfg, { pedido: '1234ABCD', importeCentimos: 900, urlNotificacion: 'a', urlOk: 'b', urlKo: 'c' })

test('la vuelta al banco solo cambia cuando se paga desde la app', () => {
  assert.equal(urlRetorno('https://x', '/pagos/ok', false), 'https://x/pagos/ok')
  assert.equal(urlRetorno('https://x', '/pro?pago=ok', true), 'https://x/pagos/app?destino=%2Fpro%3Fpago%3Dok')
})

test('el enlace de vuelta solo admite destinos conocidos', () => {
  assert.equal(destinoDeEnlaceApp(enlaceVolverApp('/mis-reservas?pestana=bonos&pago=ok')), '/mis-reservas?pestana=bonos&pago=ok')
  assert.equal(destinoDeEnlaceApp('com.ruleafit.app://pago?destino=https%3A%2F%2Fmalo'), null)
  assert.equal(destinoDeEnlaceApp('com.ruleafit.app://auth/callback?destino=%2Fpagos%2Fok'), null)
})

test('la página puente solo envía nuestros formularios a la pasarela', () => {
  assert.deepEqual(leerEnvio('#' + codificarEnvio(form.url, form.campos), cfg.codigoComercio), form)
  assert.equal(leerEnvio(codificarEnvio('https://malo.example/pago', form.campos), cfg.codigoComercio), null)
  assert.equal(leerEnvio(codificarEnvio(form.url, form.campos), '111111111'), null)
  assert.equal(leerEnvio('#no-es-json', cfg.codigoComercio), null)
})
