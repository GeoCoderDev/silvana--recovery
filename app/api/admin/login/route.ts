import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  ADMIN_COOKIE,
  ADMIN_FAIL_WINDOW_MS,
  ADMIN_MAX_FAILS,
  ADMIN_TTL_MS,
} from '@/lib/server/admin';
import { prisma } from '@/lib/server/db';
import { getEnv } from '@/lib/server/env';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { keysMatch, packAdmin } from '@/lib/server/signing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({ key: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');

  const env = getEnv();
  if (!env.CLAVE_VISUALIZACION) return fail(503, 'not_configured');

  const ctx = getCtx(req);
  const body = await readJson(req, schema);
  if (!body.ok) return body.res;

  // Anti fuerza bruta: máx. 5 fallos por IP cada 15 min.
  const fails = await prisma.adminAttempt.count({
    where: { ip: ctx.ip, success: false, createdAt: { gte: new Date(Date.now() - ADMIN_FAIL_WINDOW_MS) } },
  });
  if (fails >= ADMIN_MAX_FAILS) return fail(429, 'too_many');

  const ok = keysMatch(body.data.key, env.CLAVE_VISUALIZACION);
  await prisma.adminAttempt.create({ data: { ip: ctx.ip, success: ok } });

  if (!ok) {
    await new Promise((r) => setTimeout(r, 500)); // frena adivinanzas rápidas
    return fail(401, 'invalid');
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, packAdmin(env.SESSION_SECRET, env.CLAVE_VISUALIZACION, Date.now() + ADMIN_TTL_MS), {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(ADMIN_TTL_MS / 1000),
  });
  return res;
}
