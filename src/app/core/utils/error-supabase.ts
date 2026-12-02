import { HttpErrorResponse } from '@angular/common/http';

/** Traduce un error de Supabase a un mensaje que se entienda (y dice qué hacer). */
export function mensajeErrorSupabase(err: unknown, queIntentaba: string): string {
  const e = err as HttpErrorResponse;
  const codigo = e?.error?.code ?? '';
  const texto = `${e?.error?.message ?? ''} ${e?.error?.details ?? ''}`;
  if (e?.status === 0) return `No se pudo ${queIntentaba}: no hay conexión a internet o Supabase no responde.`;
  if (codigo === 'PGRST202' || codigo === '42703' || codigo === '42P01' || /does not exist|schema cache/i.test(texto)) {
    return `No se pudo ${queIntentaba}: falta actualizar la base de datos. Corre en Supabase el último archivo supabase-actualizacion-*.sql.`;
  }
  if (codigo === '23514') return `No se pudo ${queIntentaba}: la base de datos rechazó los datos (revisa los puntos).`;
  if (e?.status === 401 || e?.status === 403) return `No se pudo ${queIntentaba}: la clave de Supabase en environment.ts no es correcta.`;
  return `No se pudo ${queIntentaba}. ${e?.error?.message ?? 'Revisa la conexión con Supabase.'}`;
}
