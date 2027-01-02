'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabaseClient'
import {
  prepararFotoSesion, subirFotoSesion, borrarArchivosFotoSesion,
  leerFotoFavorita, guardarFotoFavorita,
} from '../../lib/fotoSesion'

// Foto opcional al publicar, con foto «favorita» (usar siempre):
//  · Al abrir Publicar, si hay favorita, ya sale puesta y con «usar siempre» activado.
//  · Al cambiarla por otra, «usar siempre» se desactiva: hay que volver a activarlo.
//  · «Quitar foto» solo afecta a esta publicación; dejar de usarla siempre es el interruptor.
// La foto nueva se sube al publicar (no antes), para no dejar archivos sueltos si se abandona.
export default function useFotoPublicar() {
  const [favoritaUrl, setFavoritaUrl] = useState(null) // la guardada en la cuenta
  const [url, setUrl] = useState(null) // foto ya subida que se usará (favorita)
  const [blob, setBlob] = useState(null) // foto nueva sin subir
  const [vista, setVista] = useState(null)
  const [usarSiempre, setUsarSiempreEstado] = useState(false)
  const [error, setError] = useState('')
  const [procesando, setProcesando] = useState(false)

  useEffect(() => {
    let vivo = true
    async function cargar() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) return
      const fav = await leerFotoFavorita(data.user.id)
      if (!vivo || !fav) return
      setFavoritaUrl(fav)
      setUrl(fav)
      setUsarSiempreEstado(true)
    }
    cargar()
    return () => { vivo = false }
  }, [])

  useEffect(() => () => { if (vista && vista.startsWith('blob:')) URL.revokeObjectURL(vista) }, [vista])

  const elegirArchivo = useCallback(async (archivo) => {
    if (!archivo) return
    setError('')
    setProcesando(true)
    try {
      const nuevo = await prepararFotoSesion(archivo)
      setBlob(nuevo)
      setUrl(null)
      setVista(URL.createObjectURL(nuevo))
      setUsarSiempreEstado(false) // cambiar la foto desactiva «usar siempre»
    } catch (e) {
      setError(e.message || 'No se pudo usar esa foto.')
    } finally {
      setProcesando(false)
    }
  }, [])

  function quitar() {
    setBlob(null)
    setUrl(null)
    setVista(null)
    setError('')
    setUsarSiempreEstado(false)
  }

  function setUsarSiempre(valor) {
    if (valor && !blob && !url) return // sin foto no hay nada que fijar
    setUsarSiempreEstado(valor)
  }

  // Foto que se muestra en el formulario (null = sin foto propia: se usará la de la categoría).
  const fotoMostrada = vista || url

  // Sube lo pendiente y devuelve la URL a usar (o null). `fallo()` borra lo subido si la publicación falla.
  async function prepararParaPublicar() {
    const { data } = await supabase.auth.getUser()
    const usuario = data.user
    if (!usuario) throw new Error('Debes iniciar sesión.')
    let urlFinal = url
    let subida = null
    if (blob) {
      urlFinal = await subirFotoSesion(blob, usuario.id)
      subida = urlFinal
    }
    return {
      url: urlFinal || null,
      async descartarSubida() {
        if (subida) await borrarArchivosFotoSesion([subida])
      },
      // Tras publicar bien (la foto ya está en la sesión, así que no se borra el archivo):
      // aplicar «usar siempre» → guardar la nueva favorita o dejar de usar la actual.
      // Devuelve la favorita resultante (para dejar el formulario listo para la siguiente).
      async confirmar() {
        try {
          if (usarSiempre && urlFinal && urlFinal !== favoritaUrl) {
            await guardarFotoFavorita(urlFinal)
            return urlFinal
          }
          if (!usarSiempre && favoritaUrl && urlFinal === favoritaUrl) {
            await guardarFotoFavorita(null)
            return null
          }
        } catch {
          /* la sesión ya está publicada; se podrá volver a marcar */
        }
        return favoritaUrl
      },
    }
  }

  // Tras publicar: se vacía la foto salvo que sea la favorita (que sigue puesta para la siguiente).
  function reiniciarTrasPublicar(favorita = favoritaUrl) {
    setBlob(null)
    setVista(null)
    setError('')
    setFavoritaUrl(favorita)
    if (favorita) {
      setUrl(favorita)
      setUsarSiempreEstado(true)
    } else {
      setUrl(null)
      setUsarSiempreEstado(false)
    }
  }

  return {
    fotoMostrada, hayFoto: !!fotoMostrada, usarSiempre, favoritaUrl, error, procesando,
    elegirArchivo, quitar, setUsarSiempre, prepararParaPublicar, reiniciarTrasPublicar,
  }
}
