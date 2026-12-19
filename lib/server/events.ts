import 'server-only';
import type { EventType, Prisma, PrismaClient } from '@prisma/client';
import { prisma } from './db';
import type { Ctx } from './http';

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Registra un evento en activity_logs. Dentro de una transacción usa `tx`
 * (si falla, la transacción falla: así log y estado nunca quedan desfasados).
 */
export async function logEvent(
  db: Db,
  sessionId: string,
  type: EventType,
  ctx: Ctx,
  payload?: Prisma.InputJsonValue,
): Promise<void> {
  await db.activityLog.create({
    data: { sessionId, eventType: type, ip: ctx.ip, userAgent: ctx.userAgent, payload },
  });
}

/** Versión para fuera de transacciones: un fallo de log nunca rompe la experiencia. */
export async function logEventSafe(
  sessionId: string,
  type: EventType,
  ctx: Ctx,
  payload?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await logEvent(prisma, sessionId, type, ctx, payload);
  } catch (err) {
    console.error('[activity_logs] no se pudo registrar', type, (err as Error).message);
  }
}
