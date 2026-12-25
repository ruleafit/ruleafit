// Dirección a la que el banco envía el aviso de un pago. En una Preview de Vercel (protegida con login) se añade
// la llave de «Protection Bypass for Automation» para que Redsys pueda entrar. En producción nunca se añade.
export function urlAvisoBanco(sitio: string, env: Record<string, string | undefined> = process.env): string {
  const url = `${sitio}/api/payments/redsys-webhook`
  const llave = env.VERCEL_ENV === 'preview' ? env.VERCEL_AUTOMATION_BYPASS_SECRET : undefined
  return llave ? `${url}?x-vercel-protection-bypass=${encodeURIComponent(llave)}` : url
}
