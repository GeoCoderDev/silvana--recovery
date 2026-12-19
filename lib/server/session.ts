import 'server-only';
import type { NextRequest, NextResponse } from 'next/server';
import type { Session } from '@prisma/client';
import { prisma } from './db';
import { getEnv } from './env';
import type { Ctx } from './http';
import { packChoice, packSid, unpackChoice, unpackSid } from './signing';

export const SID_COOKIE = 'sv_sid';
export const CHOICE_COOKIE = 'sv_choice';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Busca la sesión por cookie firmada (sin crear nada). */
export async function getSession(req: NextRequest): Promise<Session | null> {
  const { SESSION_SECRET } = getEnv();
  const sid = unpackSid(SESSION_SECRET, req.cookies.get(SID_COOKIE)?.value);
  if (sid) {
    const found = await prisma.session.findUnique({ where: { id: sid } });
    if (found) return found;
  }
  // Si borró la cookie principal pero queda la de elección, restauramos la sesión
  // (así no puede "reiniciar" para ver el otro mensaje).
  const choice = unpackChoice(SESSION_SECRET, req.cookies.get(CHOICE_COOKIE)?.value);
  if (choice) {
    return prisma.session.findUnique({ where: { id: choice.sessionId } });
  }
  return null;
}

/** Igual que getSession pero crea la sesión si no existe. */
export async function resolveSession(
  req: NextRequest,
  ctx: Ctx,
): Promise<{ session: Session; created: boolean }> {
  const existing = await getSession(req);
  if (existing) return { session: existing, created: false };
  const session = await prisma.session.create({
    data: { ip: ctx.ip, userAgent: ctx.userAgent },
  });
  return { session, created: true };
}

/** Emite/renueva las cookies firmadas HttpOnly + SameSite=Lax (+ Secure en producción). */
export function applySessionCookies(res: NextResponse, session: Session): void {
  const { SESSION_SECRET, COOKIE_SECURE } = getEnv();
  const base = {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  };
  res.cookies.set(SID_COOKIE, packSid(SESSION_SECRET, session.id), base);
  if (session.chosenOption) {
    res.cookies.set(CHOICE_COOKIE, packChoice(SESSION_SECRET, session.id, session.chosenOption), base);
  }
}
