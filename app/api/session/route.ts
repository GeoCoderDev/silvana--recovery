import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { logEventSafe } from '@/lib/server/events';
import { enforceIpBlock } from '@/lib/server/gate';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { applySessionCookies, resolveSession } from '@/lib/server/session';
import { buildState } from '@/lib/server/state';
import { initSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Se llama al abrir el link del QR: crea/recupera la sesión y devuelve la pantalla que toca. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');
  const ctx = getCtx(req);

  const body = await readJson(req, initSchema);
  if (!body.ok) return body.res;

  const { session: found, created } = await resolveSession(req, ctx);
  if (!created) {
    await prisma.session
      .update({ where: { id: found.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }

  await logEventSafe(found.id, 'PAGE_OPENED', ctx, { returning: !created, ...(body.data ?? {}) });

  const session = await enforceIpBlock(found, ctx);
  const state = await buildState(session, ctx);

  const res = NextResponse.json({ state });
  applySessionCookies(res, session);
  return res;
}
