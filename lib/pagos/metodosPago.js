// Botones de pago que se ofrecen antes de ir al banco. Google Pay no se enseña en iPhone ni iPad (allí irá Apple Pay,
// que solo se puede probar en real); desde «Tarjeta» la página del banco sigue enseñando lo que tenga el terminal.
export function metodosDisponibles() {
  const nav = typeof navigator === 'undefined' ? null : navigator
  const esIOS = !!nav && (/iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1))
  return [['tarjeta', 'Tarjeta'], ['bizum', 'Bizum'], ...(esIOS ? [] : [['googlepay', 'Google Pay']])]
}
