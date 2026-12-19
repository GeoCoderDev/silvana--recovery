import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { attemptVerify } from '@/lib/server/gate';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { applySessionCookies, resolveSession } from '@/lib/server/session';
import { buildState } from '@/lib/server/state';
import type { ApiResponse } from '@/lib/types';
import { verifySchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');
  const ctx = getCtx(req);

  const body = await readJson(req, verifySchema);
  // Un formato inválido no gasta intento (el input ya fuerza 9 dígitos).
  if (!body.ok) return body.res;

  const { session } = await resolveSession(req, ctx);
  const outcome = await attemptVerify(session.id, body.data.phone, ctx);

  let payload: ApiResponse;
  const fresh = await prisma.session.findUniqueOrThrow({ where: { id: session.id } });

  if (outcome.kind === 'wrong') {
    // Solo decimos "no coincide": jamás pistas de cercanía.
    payload = { state: { stage: 'gate', attemptsLeft: outcome.attemptsLeft }, flash: 'wrong' };
  } else if (outcome.kind === 'blocked') {
    payload = { state: { stage: 'blocked' } };
  } else {
    payload = { state: await buildState(fresh, ctx) };
  }

  const res = NextResponse.json(payload);
  applySessionCookies(res, fresh);
  return res;
}
