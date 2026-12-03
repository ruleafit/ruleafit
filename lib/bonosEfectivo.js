// Bonos pagados en efectivo (sql/118): textos y fechas. Plazos, precios y estados los decide la base de datos;
// aquí solo se enseñan.

export const ESTADOS_SOLICITUD = {
  pendiente: 'Pendiente de confirmación',
  confirmada: 'Activo',
  rechazada: 'Rechazado',
  caducada: 'Caducado',
  cancelada: 'Cancelado por el cliente',
}

export const TEXTO_COBRO = 'Confirmo que he recibido el pago de este bono fuera de RuleaFit'

// «10 de diciembre de 2026 a las 20:30 h», siempre en hora de España.
export function fechaHoraEspana(iso) {
  if (!iso) return ''
  const fecha = new Date(iso)
  const dia = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long', year: 'numeric' }).format(fecha)
  const hora = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(fecha)
  return `${dia} a las ${hora} h`
}

// Una pantalla abierta desde hace horas no debe seguir ofreciendo una solicitud vencida.
export function estadoSolicitud(solicitud, ahora = Date.now()) {
  if (solicitud.estado === 'pendiente' && new Date(solicitud.caduca_en).getTime() <= ahora) return 'caducada'
  return solicitud.estado
}

export function textoPendiente(caducaEn) {
  return `Pendiente de confirmación del organizador. Si no confirma tu pago antes del ${fechaHoraEspana(caducaEn)}, la solicitud caducará automáticamente.`
}

export function nombreBono(sesiones) {
  if (sesiones === null || sesiones === undefined) return 'Bono de sesiones ilimitadas'
  return Number(sesiones) === 1 ? 'Bono de 1 sesión' : `Bono de ${sesiones} sesiones`
}

// Los errores propios de las funciones (P0001, P0002, 42501) ya están escritos para la persona.
export function errorLegible(error) {
  return ['P0001', 'P0002', '42501'].includes(error?.code) ? error.message : 'No se ha podido completar. Inténtalo de nuevo.'
}
