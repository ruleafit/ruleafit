import { test } from 'node:test'
import assert from 'node:assert/strict'
import { urlAvisoBanco } from './urlAviso.ts'

const sitio = 'https://ejemplo.vercel.app'
const base = `${sitio}/api/payments/redsys-webhook`

test('en Preview añade la llave', () => {
  assert.equal(
    urlAvisoBanco(sitio, { VERCEL_ENV: 'preview', VERCEL_AUTOMATION_BYPASS_SECRET: 'abc123' }),
    `${base}?x-vercel-protection-bypass=abc123`
  )
})

test('en producción o sin llave no añade nada', () => {
  assert.equal(urlAvisoBanco(sitio, { VERCEL_ENV: 'production', VERCEL_AUTOMATION_BYPASS_SECRET: 'abc123' }), base)
  assert.equal(urlAvisoBanco(sitio, { VERCEL_ENV: 'preview' }), base)
})
