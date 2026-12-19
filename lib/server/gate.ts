import 'server-only';
import type { Prisma, Session } from '@prisma/client';
import { prisma } from './db';
import { getEnv } from './env';
import { logEvent } from './events';
import { hammingDistance, MAX_HAMMING_DISTANCE } from './hamming';
import type { Ctx } from './http';

export type VerifyOutcome =
  | { kind: 'ok' }
  | { kind: 'wrong'; attemptsLeft: number }
  | { kind: 'blocked' };

type Tx = Prisma.TransactionClient;

function windowStart(): Date {
  return new Date(Date.now() - getEnv().IP_LOCK_WINDOW_HOURS * 3_600_000);
}

async function countIpFailures(db: Tx | typeof prisma, ip: string): Promise<number> {
  return db.attempt.count({ where: { ip, success: false, createdAt: { gte: windowStart() } } });
}

async function blockSession(
  tx: Tx,
  session: Session,
  ctx: Ctx,
  reason: 'session' | 'ip',
): Promise<void> {
  const r = await tx.session.updateMany({
    where: { id: session.id, isBlocked: false },
    data: { isBlocked: true },
  });
  if (r.count === 1) {
    await logEvent(tx, session.id, 'ACCESS_BLOCKED', ctx, {
      reason,
      attemptsUsed: session.attemptsUsed,
    });
  }
}

/** Intentos restantes = el más restrictivo entre el límite por cookie y por IP. */
export async function getAttemptsLeft(session: Session, ctx: Ctx): Promise<number> {
  const env = getEnv();
  const ipFails = await countIpFailures(prisma, ctx.ip);
  return Math.max(
    0,
    Math.min(env.MAX_ATTEMPTS - session.attemptsUsed, env.MAX_ATTEMPTS_PER_IP - ipFails),
  );
}

/**
 * Al abrir la página: si esta IP ya agotó sus intentos (aunque sea un
 * dispositivo/cookie nuevo), la sesión nace bloqueada.
 */
export async function enforceIpBlock(session: Session, ctx: Ctx): Promise<Session> {
  if (session.isUnlocked || session.isBlocked) return session;
  const left = await getAttemptsLeft(session, ctx);
  if (left > 0) return session;
  await prisma.$transaction(async (tx) => {
    await blockSession(tx, session, ctx, 'ip');
  });
  return prisma.session.findUniqueOrThrow({ where: { id: session.id } });
}

/**
 * Valida el número en el servidor. Todo ocurre dentro de una transacción con
 * advisory locks (por IP y por sesión) para que peticiones en paralelo no
 * puedan colar más de 3 intentos.
 */
export async function attemptVerify(
  sessionId: string,
  phone: string,
  ctx: Ctx,
): Promise<VerifyOutcome> {
  const env = getEnv();

  return prisma.$transaction(async (tx): Promise<VerifyOutcome> => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'ip:' + ctx.ip}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'sid:' + sessionId}))`;

    const session = await tx.session.findUniqueOrThrow({ where: { id: sessionId } });
    if (session.isUnlocked) return { kind: 'ok' };
    if (session.isBlocked) return { kind: 'blocked' };

    const ipFails = await countIpFailures(tx, ctx.ip);
    if (session.attemptsUsed >= env.MAX_ATTEMPTS || ipFails >= env.MAX_ATTEMPTS_PER_IP) {
      await blockSession(tx, session, ctx, session.attemptsUsed >= env.MAX_ATTEMPTS ? 'session' : 'ip');
      return { kind: 'blocked' };
    }

    const distance = hammingDistance(phone, env.TARGET_PHONE);
    const success = distance <= MAX_HAMMING_DISTANCE;

    await tx.attempt.create({
      data: { sessionId, ip: ctx.ip, phoneTried: phone, success, distance },
    });
    await logEvent(tx, sessionId, 'PHONE_CHECK_ATTEMPT', ctx, { phone, success, distance });

    if (success) {
      await tx.session.update({
        where: { id: sessionId },
        data: { isUnlocked: true, unlockedAt: new Date() },
      });
      return { kind: 'ok' };
    }

    const used = session.attemptsUsed + 1;
    await tx.session.update({ where: { id: sessionId }, data: { attemptsUsed: used } });

    const left = Math.min(env.MAX_ATTEMPTS - used, env.MAX_ATTEMPTS_PER_IP - (ipFails + 1));
    if (left <= 0) {
      await blockSession(tx, { ...session, attemptsUsed: used }, ctx, used >= env.MAX_ATTEMPTS ? 'session' : 'ip');
      return { kind: 'blocked' };
    }
    return { kind: 'wrong', attemptsLeft: left };
  });
}
