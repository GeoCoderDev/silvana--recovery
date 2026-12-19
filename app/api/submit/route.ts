import { NextResponse, after, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { logEventSafe } from '@/lib/server/events';
import { fail, getCtx, isSameOrigin, readJson } from '@/lib/server/http';
import { notifySubmission } from '@/lib/server/mailer';
import { applySessionCookies, getSession } from '@/lib/server/session';
import { submitSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(403, 'forbidden');
  const ctx = getCtx(req);

  const body = await readJson(req, submitSchema);
  if (!body.ok) return body.res;
  const { phone } = body.data;

  const session = await getSession(req);
  if (!session || !session.isUnlocked || !session.chosenOption) return fail(403, 'locked');

  const submittedAt = new Date();
  // updateMany + isSubmitted:false => idempotente: solo el primer envío cuenta.
  const updated = await prisma.response.updateMany({
    where: { sessionId: session.id, isSubmitted: false },
    data: { phone, partialPhone: phone, isSubmitted: true, submittedAt },
  });

  if (updated.count === 1) {
    await logEventSafe(session.id, 'PHONE_SUBMITTED', ctx, { phone, choice: session.chosenOption });

    const choice = session.chosenOption;
    const sessionId = session.id;
    // Se envía después de responder: su pantalla de confirmación nunca espera al SMTP.
    after(async () => {
      const sent = await notifySubmission({ choice, phone, submittedAt });
      if (sent) {
        await prisma.response
          .update({ where: { sessionId }, data: { emailSentAt: new Date() } })
          .catch(() => undefined);
      }
    });
  }

  const res = NextResponse.json({ state: { stage: 'done' } });
  applySessionCookies(res, session);
  return res;
}
