'use client'

import { useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { esAppDeTienda, escucharRetornoLogin, escucharRetornoPago } from '../lib/nativo'
import { destinoTrasLogin } from '../lib/retorno'
import { reclamarInvitacionPendiente } from '../lib/invitacion'

// Solo hace algo dentro de la app de iPhone: recoge el regreso del inicio de
// sesión con Google y del pago (ambos se hacen en un navegador aparte).
export default function ManejadorApp() {
  useEffect(() => {
    return escucharRetornoLogin(supabase, async () => {
      await reclamarInvitacionPendiente(supabase) // C25
      window.location.assign(destinoTrasLogin())
    })
  }, [])

  useEffect(() => escucharRetornoPago(), [])

  // Android: hay que anotar el origen en la primera página, antes de que se pierda.
  useEffect(() => {
    esAppDeTienda()
  }, [])

  return null
}
