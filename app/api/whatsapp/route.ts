import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/db';
import { getEnv } from '@/lib/server/env';
import { logEventSafe } from '@/lib/server/events';
import { getCtx } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * El botón de WhatsApp apunta aquí en vez de a wa.me/<número>, así el número
 * nunca viaja al navegador hasta que ella realmente toca el botón.
 */
export async function GET(req: NextRequest) {
  const home = new URL('/', req.nextUrl.origin);
  const session = await getSession(req);
  if (!session?.isUnlocked) return NextResponse.redirect(home, 302);

  const response = await prisma.response.findUnique({ where: { sessionId: session.id } });
  if (!response?.isSubmitted) return NextResponse.redirect(home, 302);

  await logEventSafe(session.id, 'WHATSAPP_CLICKED', getCtx(req));

  const { TARGET_PHONE, WHATSAPP_COUNTRY_CODE } = getEnv();
  const text = encodeURIComponent('Hola 😊 soy Silvana');
  const res = NextResponse.redirect(`https://wa.me/${WHATSAPP_COUNTRY_CODE}${TARGET_PHONE}?text=${text}`, 302);
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}
