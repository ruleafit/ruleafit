'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Flag, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

const MOTIVOS = [
  ['contenido_inapropiado', 'Contenido inapropiado u ofensivo'],
  ['estafa', 'Estafa o engaño'],
  ['suplantacion', 'Suplantación de identidad'],
  ['acoso', 'Acoso o comportamiento abusivo'],
  ['peligro', 'Peligro para la seguridad'],
  ['otro', 'Otro motivo'],
]

const MOTIVOS_TITULACION = [
  ['titulacion_falsa', 'Creo que la titulación es falsa'],
  ['datos_incorrectos', 'Los datos no son correctos'],
  ['suplantacion', 'El título es de otra persona'],
  ['otro', 'Otro motivo'],
]

const MOTIVOS_FOTO = [
  ['foto_sexual', 'Contenido sexual o desnudos'],
  ['foto_drogas', 'Drogas'],
  ['foto_violenta', 'Violencia o contenido ofensivo'],
  ['foto_menores', 'Menores o personas sin su permiso'],
  ['foto_derechos', 'Foto que no es suya (derechos de autor)'],
  ['foto_otro', 'Otro motivo'],
]

const TITULOS = {
  usuario: 'Denunciar usuario',
  sesion: 'Denunciar sesión',
  titulacion: 'Denunciar titulación',
  foto_sesion: 'Denunciar foto de la sesión',
}

// Denunciar una sesión (tipo "sesion"), a un usuario (tipo "usuario") o una
// titulación (tipo "titulacion", sql/111: el informe es obligatorio). Lo
// piden las tiendas de aplicaciones para el contenido generado por usuarios.
// Las denuncias se guardan en public.denuncias (sql/068) y las revisa el
// administrador desde el panel de Supabase.
export default function BotonDenunciar({
  tipo,
  objetivoId,
  usuarioDenunciadoId,
  usuarioActual,
  etiqueta = 'Denunciar',
  className = '',
}) {
  const [abierto, setAbierto] = useState(false)
  const esFoto = tipo === 'foto_sesion'
  const esTitulacion = tipo === 'titulacion'
  const informeObligatorio = esTitulacion || esFoto
  const motivos = esFoto ? MOTIVOS_FOTO : esTitulacion ? MOTIVOS_TITULACION : MOTIVOS
  const [motivo, setMotivo] = useState(motivos[0][0])
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState(null) // { ok: boolean, texto: string }

  const claseBoton =
    className ||
    'inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7355] underline-offset-2 hover:text-[#1F2400] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5E600]'

  // Sin sesión se envía a iniciar sesión; no se denuncia a uno mismo.
  if (!usuarioActual) {
    return (
      <Link href="/login" className={claseBoton}>
        <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
        {etiqueta}
      </Link>
    )
  }
  if (usuarioDenunciadoId && usuarioDenunciadoId === usuarioActual.id) return null

  function cerrar() {
    setAbierto(false)
    setResultado(null)
    setComentario('')
    setMotivo(motivos[0][0])
  }

  async function enviar(e) {
    e.preventDefault()
    if (informeObligatorio && comentario.trim().length < 10) {
      setResultado({
        ok: false,
        texto: esFoto
          ? 'Explica por qué denuncias esta foto (al menos 10 caracteres).'
          : 'Explica qué ocurre con esta titulación (al menos 10 caracteres).',
      })
      return
    }
    setEnviando(true)
    setResultado(null)

    const { error } = await supabase.from('denuncias').insert({
      denunciante_id: usuarioActual.id,
      tipo,
      objetivo_id: objetivoId,
      usuario_denunciado_id: usuarioDenunciadoId || null,
      motivo,
      comentario: comentario.trim() || null,
    })

    setEnviando(false)

    if (!error) {
      setResultado({ ok: true, texto: 'Gracias. Hemos recibido tu denuncia y la revisaremos.' })
    } else if (error.code === '23505') {
      setResultado({ ok: true, texto: 'Ya nos avisaste de esto. Lo estamos revisando.' })
    } else {
      setResultado({
        ok: false,
        texto: error.code === 'P0001' ? error.message : 'No se pudo enviar la denuncia. Inténtalo de nuevo más tarde.',
      })
    }
  }

  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={claseBoton}>
        <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
        {etiqueta}
      </button>

      {abierto &&
        createPortal(
          <div className="fixed inset-0 z-[3000] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={cerrar}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Denunciar"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto corte-card bg-[#FBFAF3] p-5 shadow-xl sm:p-6"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <h2 className="text-lg font-extrabold text-[#1F2400]">
                  {TITULOS[tipo]}
                </h2>
                <button type="button" onClick={cerrar} aria-label="Cerrar ventana de denuncia" className="shrink-0 text-[#6B7355] hover:text-[#1F2400]">
                  <X className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>

              {resultado?.ok ? (
                <div>
                  <p className="text-sm text-[#3D4A00]">{resultado.texto}</p>
                  <button
                    type="button"
                    onClick={cerrar}
                    className="mt-4 inline-flex h-10 items-center justify-center corte-btn bg-[#B5E600] px-6 text-sm font-bold text-[#1F2400] hover:bg-[#a3d100]"
                  >
                    Cerrar
                  </button>
                </div>
              ) : (
                <form onSubmit={enviar} className="flex flex-col gap-3">
                  <p className="text-sm text-[#6B7355]">
                    {esFoto
                      ? 'Cuéntanos por qué esta foto no es adecuada. Si varias personas la denuncian, se oculta mientras la revisamos y la sesión sigue activa con la foto de su categoría.'
                      : esTitulacion
                      ? 'Escribe tu informe. Lo revisaremos para comprobar la titulación; la persona denunciada no lo verá.'
                      : 'Cuéntanos qué ocurre. Revisaremos la denuncia y actuaremos si incumple las normas.'}
                  </p>
                  {esFoto && (
                    <p className="rounded-lg bg-[#F4F7E4] px-3 py-2 text-xs text-[#3D4A00]">
                      Tu denuncia queda registrada con tu nombre de usuario, pero solo la verán los administradores de
                      Ruleafit. El organizador de la sesión no sabrá quién ha denunciado. Denunciar sin motivo real puede
                      tener consecuencias en tu cuenta.
                    </p>
                  )}
                  <div>
                    <label htmlFor="motivo-denuncia" className="mb-1 block text-sm font-medium text-[#1F2400]">
                      Motivo
                    </label>
                    <select
                      id="motivo-denuncia"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      className="block w-full rounded-lg border border-[#E2E6CF] bg-white px-3 py-2 text-sm text-[#1F2400] focus:border-[#B5E600] focus:outline-none focus:ring-2 focus:ring-[#B5E600]"
                    >
                      {motivos.map(([valor, texto]) => (
                        <option key={valor} value={valor}>{texto}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="comentario-denuncia" className="mb-1 block text-sm font-medium text-[#1F2400]">
                      {informeObligatorio ? (esFoto ? 'Motivo detallado (obligatorio)' : 'Informe (obligatorio)') : 'Detalles (opcional)'}
                    </label>
                    <textarea
                      id="comentario-denuncia"
                      value={comentario}
                      onChange={(e) => setComentario(e.target.value.slice(0, 1000))}
                      rows={4}
                      className="block w-full rounded-lg border border-[#E2E6CF] bg-white px-3 py-2 text-sm text-[#1F2400] focus:border-[#B5E600] focus:outline-none focus:ring-2 focus:ring-[#B5E600]"
                    />
                    <p className="mt-1 text-xs text-[#6B7355]">{comentario.length}/1000</p>
                  </div>
                  {resultado && !resultado.ok && <p className="text-sm text-red-700">{resultado.texto}</p>}
                  <button
                    type="submit"
                    disabled={enviando}
                    className="inline-flex h-11 items-center justify-center corte-btn bg-[#B5E600] px-6 text-sm font-bold text-[#1F2400] hover:bg-[#a3d100] disabled:opacity-60"
                  >
                    {enviando ? 'Enviando…' : 'Enviar denuncia'}
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
