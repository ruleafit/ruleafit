import { AVISOS_ZONA_VISIBLES } from '../../lib/avisosZonaVisibles'

export const metadata = {
  title: 'Política de privacidad · Ruleafit',
}

const h2Class = 'mt-10 mb-4 border-b border-zinc-200 pb-2 text-2xl font-bold text-black'
const h3Class = 'mt-6 mb-2 text-lg font-bold text-black'
const pClass = 'mb-4 leading-relaxed text-zinc-800'
const ulClass = 'mb-4 list-disc space-y-2 pl-6 leading-relaxed text-zinc-800'
const olClass = 'mb-4 list-decimal space-y-2 pl-6 leading-relaxed text-zinc-800'

export default function PoliticaPrivacidadPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-2 text-3xl font-bold text-black">POLÍTICA DE PRIVACIDAD</h1>
      <p className="mb-1 text-sm text-zinc-500">
        <strong>Sitio web:</strong> https://www.ruleafit.com
      </p>
      <p className="mb-8 text-sm text-zinc-500">
        <strong>Última actualización:</strong> 28 de noviembre de 2026
      </p>

      <h2 className={h2Class}>I. POLÍTICA DE PRIVACIDAD Y PROTECCIÓN DE DATOS</h2>
      <p className={pClass}>
        Respetando lo establecido en la legislación vigente, Ruleafit (en adelante, también Sitio Web) se compromete a adoptar las medidas técnicas y organizativas necesarias, según el nivel de seguridad adecuado al riesgo de los datos recogidos.
      </p>

      <h3 className={h3Class}>Leyes que incorpora esta política de privacidad</h3>
      <p className={pClass}>
        Esta política de privacidad está adaptada a la normativa española y europea vigente en materia de protección de datos personales en internet. En concreto, la misma respeta las siguientes normas:
      </p>
      <ul className={ulClass}>
        <li>El Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo, de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos (RGPD).</li>
        <li>La Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales (LOPD-GDD).</li>
        <li>El Real Decreto 1720/2007, de 21 de diciembre, por el que se aprueba el Reglamento de desarrollo de la Ley Orgánica 15/1999, de 13 de diciembre, de Protección de Datos de Carácter Personal (RDLOPD).</li>
        <li>La Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE).</li>
      </ul>

      <h3 className={h3Class}>Identidad del responsable del tratamiento de los datos personales</h3>
      <p className={pClass}>
        El responsable del tratamiento de los datos personales recogidos en Ruleafit es: <strong>Francisco Javier Leal Ojeda</strong>, con NIF <strong>54438246Y</strong> (en adelante, Responsable del tratamiento). Sus datos de contacto son los siguientes:
      </p>
      <ul className={ulClass}>
        <li><strong>Dirección:</strong> C/ La Portada, 16, 41318 Villaverde del Río, Sevilla</li>
        <li><strong>Email de contacto:</strong> ruleafit@gmail.com</li>
      </ul>

      <h3 className={h3Class}>Registro de Datos de Carácter Personal</h3>
      <p className={pClass}>
        En cumplimiento de lo establecido en el RGPD y la LOPD-GDD, le informamos que los datos personales recabados por Ruleafit, mediante los formularios extendidos en sus páginas quedarán incorporados y serán tratados en nuestro fichero con el fin de poder facilitar, agilizar y cumplir los compromisos establecidos entre Ruleafit y el Usuario o el mantenimiento de la relación que se establezca en los formularios que este rellene, o para atender una solicitud o consulta del mismo. Asimismo, de conformidad con lo previsto en el RGPD y la LOPD-GDD, salvo que sea de aplicación la excepción prevista en el artículo 30.5 del RGPD, se mantiene un registro de actividades de tratamiento que especifica, según sus finalidades, las actividades de tratamiento llevadas a cabo y las demás circunstancias establecidas en el RGPD.
      </p>

      <h3 className={h3Class}>Principios aplicables al tratamiento de los datos personales</h3>
      <p className={pClass}>
        El tratamiento de los datos personales del Usuario se someterá a los siguientes principios recogidos en el artículo 5 del RGPD y en el artículo 4 y siguientes de la Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales:
      </p>
      <ul className={ulClass}>
        <li><strong>Principio de licitud, lealtad y transparencia:</strong> se requerirá en todo momento el consentimiento del Usuario previa información completamente transparente de los fines para los cuales se recogen los datos personales.</li>
        <li><strong>Principio de limitación de la finalidad:</strong> los datos personales serán recogidos con fines determinados, explícitos y legítimos.</li>
        <li><strong>Principio de minimización de datos:</strong> los datos personales recogidos serán únicamente los estrictamente necesarios en relación con los fines para los que son tratados.</li>
        <li><strong>Principio de exactitud:</strong> los datos personales deben ser exactos y estar siempre actualizados.</li>
        <li><strong>Principio de limitación del plazo de conservación:</strong> los datos personales solo serán mantenidos de forma que se permita la identificación del Usuario durante el tiempo necesario para los fines de su tratamiento.</li>
        <li><strong>Principio de integridad y confidencialidad:</strong> los datos personales serán tratados de manera que se garantice su seguridad y confidencialidad.</li>
        <li><strong>Principio de responsabilidad proactiva:</strong> el Responsable del tratamiento será responsable de asegurar que los principios anteriores se cumplen.</li>
      </ul>

      <h3 className={h3Class}>Categorías de datos personales</h3>
      {AVISOS_ZONA_VISIBLES ? (
      <p className={pClass}>
        Las categorías de datos que se tratan en Ruleafit son: datos identificativos (dirección de correo electrónico, contraseña almacenada de forma cifrada, nombre de usuario público, tipo de perfil —cliente o entrenador— y el registro de las sesiones publicadas o reservadas por el Usuario) y, únicamente si el Usuario activa la función «Avisos de sesiones en mi zona», la zona habitual que él mismo elige (su nombre y las coordenadas del lugar que selecciona en el buscador, guardadas con la precisión que devuelve ese buscador), el radio, las categorías deportivas y la franja horaria preferidos y la modalidad de aviso elegida (inmediata o resumen diario). Ruleafit no accede a la ubicación del dispositivo del Usuario para esta función.
      </p>
      ) : (
      <p className={pClass}>
        Las categorías de datos que se tratan en Ruleafit son únicamente datos identificativos. En concreto, se recogen: dirección de correo electrónico, contraseña (almacenada de forma cifrada), nombre de usuario público, tipo de perfil (cliente o entrenador) y el registro de las sesiones publicadas o reservadas por el Usuario.
      </p>
      )}
      <p className={pClass}>
        Además, solo si el Usuario solicita voluntariamente una verificación de perfil, se tratan: las imágenes de su DNI, NIE o pasaporte (verificación de identidad), los datos y el documento de su centro y/o el nombre, entidad emisora, año y documento acreditativo de sus titulaciones deportivas.
      </p>
      <p className={pClass}>
        En ningún caso se tratan categorías especiales de datos personales en el sentido del artículo 9 del RGPD.
      </p>

      <h3 className={h3Class}>Verificación de identidad y de titulaciones</h3>
      <p className={pClass}>
        La verificación es voluntaria, no es necesaria para usar Ruleafit y su base legal es el consentimiento, que se otorga al enviar cada solicitud y puede retirarse en cualquier momento desde Mi cuenta.
      </p>
      <ul className={ulClass}>
        <li><strong>Documento de identidad:</strong> las imágenes se guardan en un almacenamiento privado y se utilizan únicamente para comprobar que se trata de una persona real. La comprobación puede ser automática: el sistema de Ruleafit lee el documento y compara su número, nombre, fechas y caducidad con los datos fiscales del Usuario o con los que indique al enviarlo (estos últimos no se guardan). Si todo coincide, se aprueba al momento; si no coincide o está caducado, se rechaza; en caso de duda lo revisa una persona. El Usuario puede pedir revisión manual desde el principio o tras un rechazo. Las imágenes se eliminan al aprobar o rechazar la solicitud, al retirarla o al eliminar la cuenta. Se conservan el resultado, el tipo de documento, las fechas, el motivo, quién o cómo se revisó y una huella cifrada e irreversible del número, que evita que un mismo documento verifique varias cuentas, mientras la cuenta esté abierta o hasta que el Usuario retire la verificación.</li>
        <li><strong>Centros:</strong> la razón social, el CIF y el documento aportado se comprueban de la misma forma. Si se aprueba, se muestran públicamente la insignia y la razón social. El documento se elimina al resolverse la solicitud.</li>
        <li><strong>Titulaciones deportivas:</strong> desde que se envían, el nombre del título, la entidad y el año se muestran públicamente en el perfil y en las sesiones del Usuario como «Titulación declarada»; tras la revisión de una persona pasan a «Titulación acreditada». El documento solo lo ve el equipo de Ruleafit y no se muestra a otros usuarios. Se elimina si se rechaza, si el Usuario borra la titulación o si elimina su cuenta.</li>
        <li><strong>Denuncias de titulaciones:</strong> cualquier usuario con sesión iniciada puede enviar un informe sobre una titulación. Se guardan el informe, quién lo envía y los datos de la titulación denunciada para que el equipo de Ruleafit pueda comprobarla. La persona denunciada no tiene acceso a la denuncia ni a la identidad de quien la envía a través de la plataforma.</li>
        <li><strong>Tarjeta guardada:</strong> solo si marcas «Guardar mi tarjeta» al pagar. El banco conserva la tarjeta; Ruleafit guarda una referencia que solo sirve en este comercio, la caducidad y, si el banco las envía, las cuatro últimas cifras. Puedes borrarla en «Mi cuenta» y se elimina al dar de baja la cuenta.</li>
      </ul>

      <h3 className={h3Class}>Base legal para el tratamiento de los datos personales</h3>
      <p className={pClass}>
        La base legal para el tratamiento de los datos personales es el consentimiento. Ruleafit se compromete a recabar el consentimiento expreso y verificable del Usuario para el tratamiento de sus datos personales para uno o varios fines específicos.
      </p>
      <p className={pClass}>
        El Usuario tendrá derecho a retirar su consentimiento en cualquier momento. Será tan fácil retirar el consentimiento como darlo. Como regla general, la retirada del consentimiento no condicionará el uso del Sitio Web.
      </p>
      {AVISOS_ZONA_VISIBLES && (
        <p className={pClass}>
          El tratamiento de la zona habitual y de las preferencias de aviso de «Avisos de sesiones en mi zona» se basa en el consentimiento del Usuario, que se otorga al activar esa función y puede retirarse en cualquier momento desactivándola en Mi cuenta, sin que ello afecte al resto del servicio.
        </p>
      )}
      <p className={pClass}>
        En las ocasiones en las que el Usuario deba o pueda facilitar sus datos a través de formularios para realizar consultas, solicitar información o por motivos relacionados con el contenido del Sitio Web, se le informará en caso de que la cumplimentación de alguno de ellos sea obligatoria debido a que los mismos sean imprescindibles para el correcto desarrollo de la operación realizada.
      </p>

      <h3 className={h3Class}>Fines del tratamiento a que se destinan los datos personales</h3>
      <p className={pClass}>
        Los datos personales son recabados y gestionados por Ruleafit con la finalidad de poder facilitar, agilizar y cumplir los compromisos establecidos entre el Sitio Web y el Usuario o el mantenimiento de la relación que se establezca en los formularios que este último rellene o para atender una solicitud o consulta.
      </p>
      <p className={pClass}>
        En concreto, los datos se utilizan para crear y mantener la cuenta del Usuario, permitir la publicación de sesiones por parte de los entrenadores, gestionar las reservas y cancelaciones de los clientes, y administrar el sistema de puntos de fidelización de la plataforma.
      </p>
      <p className={pClass}>
        Ruleafit <strong>no</strong> utiliza los datos personales del Usuario con fines publicitarios, no realiza estudios de marketing, no elabora perfiles comerciales y no cede datos a terceros con fines comerciales.
      </p>
      <p className={pClass}>
        Si el Usuario reserva una sesión, su nombre de usuario público (@) solo se muestra a otros participantes si el Usuario lo activa voluntariamente en Mi cuenta (opción «Mostrar mi @ a otros participantes»); en caso contrario aparece como «Usuario anónimo», sin ningún otro dato que lo identifique. Cuando lo activa, se muestra, en el detalle de las sesiones que reserva, a otros usuarios que hayan iniciado sesión. El organizador de la sesión puede ver siempre el usuario de quienes han reservado. La preferencia está desactivada por defecto, se aplica a todas las reservas del Usuario (presentes y futuras), puede cambiarse en cualquier momento y se conserva mientras la cuenta esté abierta.
      </p>
      <p className={pClass}>
        Si una persona representante de un gimnasio o centro deportivo envía el formulario de la página «Para centros» (/centros), Ruleafit trata el nombre del centro, la ciudad o municipio, el nombre de la persona de contacto, su correo electrónico, su teléfono y mensaje (ambos opcionales) y el tipo de solicitud únicamente para responder a esa solicitud de información o demostración. La base legal es el consentimiento, que se otorga al aceptar esta política al enviar el formulario. Estos datos no se utilizan para enviar comunicaciones comerciales ni se muestran públicamente; se guardan en una base de datos privada y se notifican por correo electrónico al equipo de Ruleafit. Enviar el formulario no es necesario para crear una cuenta.
      </p>
      {AVISOS_ZONA_VISIBLES && (
        <p className={pClass}>
          Si el Usuario activa «Avisos de sesiones en mi zona», Ruleafit utiliza su zona habitual y sus preferencias exclusivamente para avisarle, en la campana de la aplicación y, si ha permitido las notificaciones, mediante notificación push, de las nuevas sesiones publicadas cerca de él, ya sea de forma inmediata o en un resumen diario a las 20:30 (hora de España peninsular). Estos datos no se utilizan con fines publicitarios ni se muestran a otros usuarios o a los entrenadores.
        </p>
      )}
      <p className={pClass}>
        En el momento en que se obtengan los datos personales, se informará al Usuario acerca del fin o fines específicos del tratamiento a que se destinarán los datos personales; es decir, del uso o usos que se dará a la información recopilada.
      </p>

      <h3 className={h3Class}>Períodos de retención de los datos personales</h3>
      <p className={pClass}>
        Los datos personales solo serán retenidos durante el tiempo mínimo necesario para los fines de su tratamiento y, en todo caso, únicamente durante el siguiente plazo: mientras el Usuario mantenga su cuenta activa y, tras su baja, durante los plazos legalmente exigibles, o hasta que el Usuario solicite su supresión.
      </p>
      <p className={pClass}>
        Los datos fiscales, de facturación y de pagos (datos identificativos y fiscales del organizador, IBAN, facturas, cobros, liquidaciones y devoluciones) se conservan, tras la baja de la cuenta, bloqueados durante seis años, conforme a la normativa mercantil y tributaria. Durante ese plazo solo se utilizan para atender requerimientos de las Administraciones Públicas, jueces y tribunales; transcurrido, se suprimen. Al eliminar la cuenta, el resto de datos personales se anonimizan o se suprimen.
      </p>
      {AVISOS_ZONA_VISIBLES && (
        <p className={pClass}>
          La zona habitual y las preferencias de «Avisos de sesiones en mi zona» se conservan mientras la cuenta esté abierta. Si el Usuario desactiva la función, deja de recibir avisos y esos datos dejan de utilizarse para enviarlos, pero la configuración permanece guardada e inactiva en su cuenta para que pueda reactivarla; el Usuario puede solicitar su supresión en cualquier momento ejerciendo sus derechos conforme a esta política, y se eliminan siempre al eliminar la cuenta. Los avisos recibidos se conservan en el historial de notificaciones de forma limitada (los más recientes) y los registros técnicos asociados a su envío se eliminan automáticamente en un plazo máximo de 90 días.
        </p>
      )}
      <p className={pClass}>
        Las solicitudes del formulario de centros que no lleguen a convertirse en una relación con Ruleafit se conservan, como criterio general, durante un máximo de 12 meses desde el último contacto, salvo que existan obligaciones legales aplicables, y se revisan y eliminan pasado ese plazo o antes si la persona interesada solicita su supresión. Si el centro se registra y establece una relación con Ruleafit, sus datos se gestionan conforme a la política aplicable a esa relación.
      </p>
      <p className={pClass}>
        En el momento en que se obtengan los datos personales, se informará al Usuario acerca del plazo durante el cual se conservarán los datos personales o, cuando eso no sea posible, los criterios utilizados para determinar este plazo.
      </p>

      <h3 className={h3Class}>Destinatarios de los datos personales</h3>
      <p className={pClass}>
        Los datos personales del Usuario serán compartidos con los siguientes destinatarios, que actúan como encargados del tratamiento por cuenta del Responsable:
      </p>
      <ol className={olClass}>
        <li><strong>Vercel Inc.</strong>, con domicilio en 440 N Barranca Avenue #4133, Covina, CA 91723, Estados Unidos. Contacto: privacy@vercel.com. Finalidad: alojamiento del sitio web.</li>
        <li><strong>Supabase, Inc.</strong>, Estados Unidos. Contacto: privacy@supabase.com. Finalidad: alojamiento de la base de datos y gestión de la autenticación de usuarios. Los servidores de base de datos están ubicados en la Unión Europea (Irlanda).</li>
      </ol>
      <p className={pClass}>
        Cuando el Usuario envía una solicitud de verificación, el equipo de Ruleafit recibe un aviso por correo electrónico a través de Resend con su nombre de usuario y el tipo de solicitud, sin documentos adjuntos. Los documentos se almacenan en Supabase.
      </p>
      <p className={pClass}>
        Ruleafit utiliza Resend (Resend, Inc., Estados Unidos), como encargado del tratamiento, para enviar todos los correos electrónicos de la plataforma: confirmación de cuenta y recuperación de contraseña, comunicaciones del servicio y avisos internos al equipo de Ruleafit (comentarios, denuncias, solicitudes de verificación y solicitudes de centros). Para ello Resend recibe la dirección de correo del destinatario y el contenido del mensaje.
      </p>
      <p className={pClass}>
        Los datos enviados mediante el formulario de centros se envían, además, por correo electrónico al equipo de Ruleafit a través de Resend (Resend, Inc., Estados Unidos), que actúa como encargado del tratamiento con la finalidad de enviar correo electrónico transaccional.
      </p>
      {AVISOS_ZONA_VISIBLES && (
        <p className={pClass}>
          Si el Usuario activa las notificaciones push, para entregarlas se utilizan los servicios de mensajería del navegador o del sistema operativo de su dispositivo (como Google o Apple), que reciben el contenido de la notificación y un identificador técnico del dispositivo.
        </p>
      )}

      <h3 className={h3Class}>Transferencias internacionales de datos</h3>
      <p className={pClass}>
        Estos proveedores son entidades constituidas en Estados Unidos, por lo que puede producirse una transferencia internacional de datos personales fuera del Espacio Económico Europeo. Dichas transferencias se realizan al amparo de las garantías adecuadas previstas en el capítulo V del RGPD, en particular mediante las cláusulas contractuales tipo aprobadas por la Comisión Europea, recogidas en los acuerdos de tratamiento de datos publicados por cada proveedor.
      </p>

      <h3 className={h3Class}>Datos personales de menores de edad</h3>
      <p className={pClass}>
        Ruleafit se dirige exclusivamente a personas mayores de 18 años. Las personas menores de 18 años no pueden crear una cuenta propia ni contratar o pagar a través de Ruleafit, y al registrarse cada Usuario declara ser mayor de edad. Si Ruleafit tiene conocimiento de que una cuenta pertenece a una persona menor de 18 años, podrá suspenderla o eliminarla y suprimirá sus datos personales, salvo los que deba conservar por obligación legal. El padre, la madre o el tutor legal puede comunicarlo en la dirección de contacto indicada en esta Política de Privacidad.
      </p>

      <h3 className={h3Class}>Secreto y seguridad de los datos personales</h3>
      <p className={pClass}>
        Ruleafit se compromete a adoptar las medidas técnicas y organizativas necesarias, según el nivel de seguridad adecuado al riesgo de los datos recogidos, de forma que se garantice la seguridad de los datos de carácter personal y se evite la destrucción, pérdida o alteración accidental o ilícita de datos personales transmitidos, conservados o tratados de otra forma, o la comunicación o acceso no autorizados a dichos datos.
      </p>
      <p className={pClass}>
        El Sitio Web cuenta con un certificado SSL (Secure Socket Layer), que asegura que los datos personales se transmiten de forma segura y confidencial, al ser la transmisión de los datos entre el servidor y el Usuario, y en retroalimentación, totalmente cifrada o encriptada.
      </p>
      <p className={pClass}>
        Sin embargo, debido a que Ruleafit no puede garantizar la inexpugnabilidad de internet ni la ausencia total de hackers u otros que accedan de modo fraudulento a los datos personales, el Responsable del tratamiento se compromete a comunicar al Usuario sin dilación indebida cuando ocurra una violación de la seguridad de los datos personales que sea probable que entrañe un alto riesgo para los derechos y libertades de las personas físicas. Siguiendo lo establecido en el artículo 4 del RGPD, se entiende por violación de la seguridad de los datos personales toda violación de la seguridad que ocasione la destrucción, pérdida o alteración accidental o ilícita de datos personales transmitidos, conservados o tratados de otra forma, o la comunicación o acceso no autorizados a dichos datos.
      </p>
      <p className={pClass}>
        Los datos personales serán tratados como confidenciales por el Responsable del tratamiento, quien se compromete a informar de y a garantizar por medio de una obligación legal o contractual que dicha confidencialidad sea respetada por sus empleados, asociados, y toda persona a la cual le haga accesible la información.
      </p>

      <h3 className={h3Class}>Derechos derivados del tratamiento de los datos personales</h3>
      <p className={pClass}>
        El Usuario tiene sobre Ruleafit y podrá, por tanto, ejercer frente al Responsable del tratamiento los siguientes derechos reconocidos en el RGPD y la Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales:
      </p>
      <ul className={ulClass}>
        <li><strong>Derecho de acceso:</strong> Es el derecho del Usuario a obtener confirmación de si Ruleafit está tratando o no sus datos personales y, en caso afirmativo, obtener información sobre sus datos concretos de carácter personal y del tratamiento que Ruleafit haya realizado o realice, así como, entre otra, de la información disponible sobre el origen de dichos datos y los destinatarios de las comunicaciones realizadas o previstas de los mismos.</li>
        <li><strong>Derecho de rectificación:</strong> Es el derecho del Usuario a que se modifiquen sus datos personales que resulten ser inexactos o, teniendo en cuenta los fines del tratamiento, incompletos.</li>
        <li><strong>Derecho de supresión (&quot;el derecho al olvido&quot;):</strong> Es el derecho del Usuario, siempre que la legislación vigente no establezca lo contrario, a obtener la supresión de sus datos personales cuando estos ya no sean necesarios para los fines para los cuales fueron recogidos o tratados; el Usuario haya retirado su consentimiento al tratamiento y este no cuente con otra base legal; el Usuario se oponga al tratamiento y no exista otro motivo legítimo para continuar con el mismo; los datos personales hayan sido tratados ilícitamente; los datos personales deban suprimirse en cumplimiento de una obligación legal; o los datos personales hayan sido obtenidos en relación con una oferta directa de servicios de la sociedad de la información a un menor (artículo 8.1 del RGPD). Además de suprimir los datos, el Responsable del tratamiento, teniendo en cuenta la tecnología disponible y el coste de su aplicación, deberá adoptar medidas razonables para informar a los responsables que estén tratando los datos personales de la solicitud del interesado de supresión de cualquier enlace a esos datos personales.</li>
        <li><strong>Derecho a la limitación del tratamiento:</strong> Es el derecho del Usuario a limitar el tratamiento de sus datos personales. El Usuario tiene derecho a obtener la limitación del tratamiento cuando impugne la exactitud de sus datos personales; el tratamiento sea ilícito; el Responsable del tratamiento ya no necesite los datos personales, pero el Usuario lo necesite para hacer reclamaciones; y cuando el Usuario se haya opuesto al tratamiento.</li>
        <li><strong>Derecho a la portabilidad de los datos:</strong> En caso de que el tratamiento se efectúe por medios automatizados, el Usuario tendrá derecho a recibir del Responsable del tratamiento sus datos personales en un formato estructurado, de uso común y lectura mecánica, y a transmitirlos a otro responsable del tratamiento. Siempre que sea técnicamente posible, el Responsable del tratamiento transmitirá directamente los datos a ese otro responsable.</li>
        <li><strong>Derecho de oposición:</strong> Es el derecho del Usuario a que no se lleve a cabo el tratamiento de sus datos de carácter personal o se cese el tratamiento de los mismos por parte de Ruleafit.</li>
        <li><strong>Derecho a no ser objeto de una decisión basada únicamente en el tratamiento automatizado, incluida la elaboración de perfiles:</strong> Es el derecho del Usuario a no ser objeto de una decisión individualizada basada únicamente en el tratamiento automatizado de sus datos personales, incluida la elaboración de perfiles, existente salvo que la legislación vigente establezca lo contrario.</li>
      </ul>
      <p className={pClass}>
        Así pues, el Usuario podrá ejercitar sus derechos mediante comunicación escrita dirigida al Responsable del tratamiento con la referencia &quot;RGPD-https://www.ruleafit.com&quot;, especificando:
      </p>
      <ul className={ulClass}>
        <li>Nombre, apellidos del Usuario y copia del DNI. En los casos en que se admita la representación, será también necesaria la identificación por el mismo medio de la persona que representa al Usuario, así como el documento acreditativo de la representación. La fotocopia del DNI podrá ser sustituida, por cualquier otro medio válido en derecho que acredite la identidad.</li>
        <li>Petición con los motivos específicos de la solicitud o información a la que se quiere acceder.</li>
        <li>Domicilio a efecto de notificaciones.</li>
        <li>Fecha y firma del solicitante.</li>
        <li>Todo documento que acredite la petición que formula.</li>
      </ul>
      <p className={pClass}>
        Esta solicitud y todo otro documento adjunto podrá enviarse a la siguiente dirección y/o correo electrónico:
      </p>
      <ul className={ulClass}>
        <li><strong>Dirección postal:</strong> C/ La Portada, 16, 41318 Villaverde del Río, Sevilla</li>
        <li><strong>Correo electrónico:</strong> ruleafit@gmail.com</li>
      </ul>

      <h3 className={h3Class}>Enlaces a sitios web de terceros</h3>
      <p className={pClass}>
        El Sitio Web puede incluir hipervínculos o enlaces que permiten acceder a páginas web de terceros distintos de Ruleafit, y que por tanto no son operados por Ruleafit. Los titulares de dichos sitios web dispondrán de sus propias políticas de protección de datos, siendo ellos mismos, en cada caso, responsables de sus propios ficheros y de sus propias prácticas de privacidad.
      </p>

      <h3 className={h3Class}>Reclamaciones ante la autoridad de control</h3>
      <p className={pClass}>
        En caso de que el Usuario considere que existe un problema o infracción de la normativa vigente en la forma en la que se están tratando sus datos personales, tendrá derecho a la tutela judicial efectiva y a presentar una reclamación ante una autoridad de control, en particular, en el Estado en el que tenga su residencia habitual, lugar de trabajo o lugar de la supuesta infracción. En el caso de España, la autoridad de control es la Agencia Española de Protección de Datos (https://www.aepd.es/).
      </p>

      <h2 className={h2Class}>II. ACEPTACIÓN Y CAMBIOS EN ESTA POLÍTICA DE PRIVACIDAD</h2>
      <p className={pClass}>
        Es necesario que el Usuario haya leído y esté conforme con las condiciones sobre la protección de datos de carácter personal contenidas en esta Política de Privacidad, así como que acepte el tratamiento de sus datos personales para que el Responsable del tratamiento pueda proceder al mismo en la forma, durante los plazos y para las finalidades indicadas. El uso del Sitio Web implicará la aceptación de la Política de Privacidad del mismo.
      </p>
      <p className={pClass}>
        Ruleafit se reserva el derecho a modificar su Política de Privacidad, de acuerdo a su propio criterio, o motivado por un cambio legislativo, jurisprudencial o doctrinal de la Agencia Española de Protección de Datos. Los cambios o actualizaciones de esta Política de Privacidad no serán notificados de forma explícita al Usuario. Se recomienda al Usuario consultar esta página de forma periódica para estar al tanto de los últimos cambios o actualizaciones.
      </p>
      <p className={pClass}>
        Esta Política de Privacidad fue actualizada para adaptarse al Reglamento (UE) 2016/679 del Parlamento Europeo y del Consejo, de 27 de abril de 2016, relativo a la protección de las personas físicas en lo que respecta al tratamiento de datos personales y a la libre circulación de estos datos (RGPD) y a la Ley Orgánica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales.
      </p>
    </main>
  )
}
