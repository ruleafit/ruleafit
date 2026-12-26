import { test } from 'node:test'
import assert from 'node:assert/strict'
import { caducidadLegible, tarjetaCaducada } from './tarjetaGuardada.ts'

test('la tarjeta guardada vale hasta el final de su mes de caducidad', () => {
  const hoy = new Date(2027, 11, 15)
  assert.equal(tarjetaCaducada('2712', hoy), false)
  assert.equal(tarjetaCaducada('2711', hoy), true)
  assert.equal(tarjetaCaducada(null, hoy), false)
  assert.equal(caducidadLegible('2712'), '12/27')
})
