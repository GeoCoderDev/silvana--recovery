import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// DIAGNÓSTICO TEMPORAL: ábrelo en el navegador (/api/health) para ver qué falla
// en producción. No imprime valores secretos, solo nombres de variables y el
// mensaje de error de la base. BÓRRALO cuando todo funcione.
const REQUIRED = ['DATABASE_URL', 'TARGET_PHONE', 'SESSION_SECRET', 'CLAVE_VISUALIZACION'] as const;

export async function GET() {
  const env: Record<string, string> = {};
  for (const k of REQUIRED) {
    const v = process.env[k];
    env[k] = !v ? 'FALTA' : k === 'SESSION_SECRET' && v.length < 32 ? `muy corta (${v.length}, mínimo 32)` : 'ok';
  }
  if (process.env.TARGET_PHONE && !/^\d{9}$/.test(process.env.TARGET_PHONE)) env.TARGET_PHONE = 'debe tener 9 dígitos';

  const db: Record<string, string> = {};
  try {
    await prisma.$queryRaw`SELECT 1`;
    db.conexion = 'ok';
    for (const t of ['sessions', 'attempts', 'responses', 'activity_logs', 'admin_attempts']) {
      try {
        await prisma.$queryRawUnsafe(`SELECT 1 FROM "${t}" LIMIT 1`);
        db[t] = 'ok';
      } catch (e) {
        db[t] = `ERROR: ${(e as Error).message.split('\n').slice(-1)[0].slice(0, 200)}`;
      }
    }
  } catch (e) {
    db.conexion = `ERROR: ${(e as Error).message.split('\n').slice(-1)[0].slice(0, 300)}`;
  }

  return NextResponse.json({ env, db });
}
