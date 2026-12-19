import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { logEventSafe } from '@/lib/server/events';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';
import { draftSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Autoguardado silencioso del número mientras ella escribe (también lo usa
 * navigator.sendBeacon al cerrar la pestaña). `seq` evita que un borrador viejo
 * que llegó tarde pise a uno más nuevo.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');
  const ctx = getCtx(req);

  const body = await readJson(req, draftSchema);
  if (!body.ok) return body.res;
  const { phone, seq } = body.data;

  const session = await getSession(req);
  if (!session || !session.isUnlocked || !session.chosenOption) return fail(403, 'locked');

  const updated = await prisma.response.updateMany({
    where: { sessionId: session.id, isSubmitted: false, draftSeq: { lt: BigInt(seq) } },
    data: {
      partialPhone: phone,
      draftSeq: BigInt(seq),
      // Si ya tiene los 9 dígitos, también queda en `phone` por si se cierra todo.
      ...(phone.length === 9 ? { phone } : {}),
    },
  });

  if (updated.count === 1) {
    await logEventSafe(session.id, 'PHONE_DRAFT_UPDATED', ctx, { partial: phone, length: phone.length });
  }

  return NextResponse.json({ ok: true });
}
