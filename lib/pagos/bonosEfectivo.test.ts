import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estadoSolicitud, fechaHoraEspana, nombreBono, textoPendiente } from '../bonosEfectivo.js'

test('la fecha límite se muestra en hora de España, en invierno y en verano', () => {
  assert.equal(fechaHoraEspana('2026-12-10T19:30:00Z'), '10 de diciembre de 2026 a las 20:30 h')
  assert.equal(fechaHoraEspana('2026-07-10T18:30:00Z'), '10 de julio de 2026 a las 20:30 h')
  assert.match(textoPendiente('2026-12-10T19:30:00Z'), /antes del 10 de diciembre de 2026 a las 20:30 h, la solicitud caducará/)
})

test('una pendiente vencida se enseña caducada, también en el instante exacto', () => {
  const s = { estado: 'pendiente', caduca_en: '2026-12-10T19:30:00Z' }
  const limite = Date.parse(s.caduca_en)
  assert.equal(estadoSolicitud(s, limite - 1), 'pendiente')
  assert.equal(estadoSolicitud(s, limite), 'caducada')
  assert.equal(estadoSolicitud({ ...s, estado: 'rechazada' }, limite + 1), 'rechazada')
})

test('nombre del bono, igual que nombre_bono() en sql/118', () => {
  assert.equal(nombreBono(null), 'Bono de sesiones ilimitadas')
  assert.equal(nombreBono(1), 'Bono de 1 sesión')
  assert.equal(nombreBono(8), 'Bono de 8 sesiones')
})
