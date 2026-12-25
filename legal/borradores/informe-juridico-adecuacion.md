# Adecuación al informe jurídico (25-dic-2026) — estado punto por punto

Rama de trabajo: `claude/adaptar-informe-juridico` (sale de `feat/pagos-mejoras`). Sin commit ni publicación.

| # | Punto del informe | Estado | Qué falta / quién |
|---|---|---|---|
| I.1 | Aviso legal (art. 10 LSSI) en el pie, con titular, NIF, domicilio y correo | **Hecho en la rama:** titular Francisco Javier Leal Ojeda (autónomo), en aviso legal, privacidad, eliminar cuenta y borradores. | Confirmar que Hacienda y el alta de autónomo coinciden con ese domicilio. |
| I.2 | Intermediario tecnológico, sin relación laboral | Hecho en aviso legal y borradores. | — |
| I.3 | Casillas separadas y desmarcadas: condiciones / privacidad | **Hecho en esta rama** (registro tenía una sola casilla que solo enlazaba el aviso legal; ahora hay dos y la de privacidad enlaza `/privacidad`). | Probar en el Preview de `feat/pagos-mejoras`. |
| I.4 | Dos cuerpos de condiciones (alumnos / entrenadores) | Borradores existen (`terminos-y-condiciones.md`, `condiciones-entrenadores.md`) y cubren cancelación 2 h, desistimiento, bonos, riesgo deportivo, mandato, 10 %, liquidaciones, Pro 40 €. Añadido: info precontractual profesional/particular, P2B, DSA, indemnidad de imágenes. No están publicados ni enlazados. | Revisión del jurista; crear páginas y casillas al activar pagos. Mostrar en la ficha si el organizador es profesional o particular (hoy no se muestra). |
| I.5 | Validar con el banco la retención de fondos (Ley 19/2018, pagos divididos) | Pendiente. No se tocan las liquidaciones. | **Usuario**: respuesta de CaixaBank/Comercia. |
| II.1 | Edad 14 vs 18 | Corregido a 18 en `feat/pagos-mejoras` (política, aviso, registro). **Producción sigue mostrando 14.** | Llegará a producción al fusionar la rama. |
| II.2 | Ubicación "aproximada" vs precisa | **Corregido el texto** (política en `legal/` y `app/privacidad`): ahora dice que se guardan las coordenadas del lugar elegido con la precisión del buscador. Alternativa técnica: redondear al guardar (cambio de código + SQL), no hecha. | Decidir si se prefiere redondear. |
| II.3 | Política: datos fiscales, bancarios, verificación de identidad/titulaciones, plazos y bloqueo fiscal de 6 años | Parcial: DNI y verificación ya aparecen; falta revisar fiscales/bancarios y el plazo exacto de 6 años (los borradores dicen «entre 4 y 6 años [REVISAR]»). | Redactar tras confirmar plazo con el gestor. |
| II.4 | Transferencias a EE. UU. (Vercel, Supabase, Resend) | Vercel, Supabase y Resend ya figuran con transferencia y garantías; Resend se cita para centros y verificaciones, **no para todos los correos** (registro/auth, avisos, feedback, denuncias). | Ampliar la mención de Resend. Texto propuesto en el documento de noviembre. |
| II.5 | Cookies / Consent Mode v2 | No hay analítica, anuncios ni píxeles en el código (solo almacenamiento técnico). No hace falta banner hoy; el borrador de cookies existe sin publicar. | Si se añade analítica o Google Ads: banner y Consent Mode v2. |
| III.1 | Publicidad y popups móviles | No hay anuncios. Popups del mapa son de contenido. | Solo si se añaden anuncios. |
| III.2 | Fotos con licencia comercial | 7 fotos en `public/imagenes` (portada, comunidad, fuerza, running, yoga, combate, quedadas). No consta su origen/licencia en el repo. | **Usuario**: aportar licencia o procedencia de cada una (o sustituirlas). |
| III.3 | Indemnidad por imágenes de entrenadores | **Añadida** al borrador de condiciones de entrenadores (apartado 14). | Revisión del jurista. |
| III.4 | Contraste de iconos | En /clases los filtros se ven bien. Lo más parecido: iconos lima (#B5E600) sobre círculo lima claro en la portada. **Corregido** (icono verde oscuro). | Si es otra pantalla, decir cuál. |
| III.5 | Ventajas en una columna en móvil | **Corregido** en la portada (`PuntosHome`: 2 columnas; `CaptacionEntrenadores`: 3 compactas). | Ver en Preview. |
| Asesor | LOPD y seguro de responsabilidad civil ante hackeos | LOPD: ver II. Seguro: decisión del usuario. | **Usuario**. |

Territorios: se admiten Canarias, Ceuta, Melilla y forales (decisión del usuario); falta saber con el gestor qué impuesto (IGIC/IPSI/IVA) lleva la comisión.
