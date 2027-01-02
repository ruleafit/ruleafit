# Borrador: cláusulas sobre fotos de sesiones (para revisión del asesor)

Estado: BORRADOR, no publicado. Va con sql/131 (foto propia en sesiones). Revisar antes de abrir al público.

## Aviso legal (apartado de contenido aportado por el Usuario)
> Las imágenes que el Usuario sube como foto de una sesión forman parte del contenido que aporta bajo su exclusiva
> responsabilidad. El Usuario garantiza que (i) es titular de la imagen o dispone de los derechos necesarios para
> usarla; (ii) si en ella aparecen personas, cuenta con su consentimiento para publicarla, y no aparecen menores de edad
> identificables sin la autorización de sus representantes legales; y (iii) no contiene contenido sexual, violento,
> discriminatorio, relacionado con drogas, ni ningún otro contenido ilícito o contrario a estas condiciones. Ruleafit
> podrá ocultar o retirar cualquier imagen, sin previo aviso, cuando reciba denuncias o cuando considere que incumple
> estas condiciones, y suspender o cancelar la cuenta de quien reincida. Ruleafit no revisa las imágenes antes de su
> publicación. El Usuario concede a Ruleafit la licencia gratuita y no exclusiva ya prevista para mostrar la imagen en
> la plataforma (listados, ficha de la sesión y al compartirla).

## Política de privacidad
- Dato nuevo: fotos de sesiones que sube el organizador. Finalidad: mostrarlas en su sesión. Base: ejecución del servicio.
- Se almacenan en Supabase (UE, Irlanda). Se eliminan al retirar la foto, al borrar la cuenta o cuando el administrador la retira.
- Se eliminan los metadatos de la foto (ubicación GPS, modelo del dispositivo) antes de subirla.
- Denuncias de fotos: se guarda quién denuncia y el motivo; solo lo ven los administradores, nunca el organizador.
  Conservación: igual que el resto de denuncias (sql/068).
- Si alguien aparece en una foto sin su permiso, puede pedir su retirada con «Denunciar foto» o por correo.

## Pregunta para el asesor
¿Basta con denuncia y retirada (sin revisión previa) para ser prestador de alojamiento (art. 16 LSSI y art. 6 del
Reglamento (UE) 2022/2065) y no responder mientras no haya conocimiento efectivo?
