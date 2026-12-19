import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { logEvent } from '@/lib/server/events';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { otherChoice } from '@/lib/server/messages';
import { applySessionCookies, getSession } from '@/lib/server/session';
import { buildState } from '@/lib/server/state';
import { choiceSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Elige "SI" o "NO". La elección es definitiva: se guarda en BD + cookie firmada
 * y la otra opción queda bloqueada. Si ya había elegido, se ignora lo que pida
 * ahora y se devuelve el mensaje de su primera elección.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');
  const ctx = getCtx(req);

  const body = await readJson(req, choiceSchema);
  if (!body.ok) return body.res;
  const { choice } = body.data;

  const current = await getSession(req);
  if (!current || !current.isUnlocked) return fail(403, 'locked');

  const session = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'sid:' + current.id}))`;
    const s = await tx.session.findUniqueOrThrow({ where: { id: current.id } });

    if (s.chosenOption) {
      await logEvent(tx, s.id, 'CHOICE_SELECTED', ctx, {
        requested: choice,
        enforced: s.chosenOption,
        ignored: true,
      });
      return s;
    }

    const updated = await tx.session.update({
      where: { id: s.id },
      data: { chosenOption: choice, lockedOption: otherChoice(choice), choiceAt: new Date() },
    });
    await tx.response.upsert({
      where: { sessionId: s.id },
      create: { sessionId: s.id, choice },
      update: {},
    });
    await logEvent(tx, s.id, 'CHOICE_SELECTED', ctx, {
      choice,
      lockedOption: otherChoice(choice),
    });
    return updated;
  });

  const res = NextResponse.json({ state: await buildState(session, ctx) });
  applySessionCookies(res, session);
  return res;
}
