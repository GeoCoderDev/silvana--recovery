import 'server-only';
import type { Session } from '@prisma/client';
import type { ClientState } from '@/lib/types';
import { prisma } from './db';
import { getAttemptsLeft } from './gate';
import type { Ctx } from './http';
import { messageFor, questionCopy } from './messages';

/**
 * Traduce el estado de la sesión (BD) a lo que puede ver el cliente.
 * Los textos secretos SOLO se incluyen cuando la sesión ya los merece.
 */
export async function buildState(session: Session, ctx: Ctx): Promise<ClientState> {
  if (!session.isUnlocked) {
    if (session.isBlocked) return { stage: 'blocked' };
    return { stage: 'gate', attemptsLeft: await getAttemptsLeft(session, ctx) };
  }

  if (!session.chosenOption) {
    return { stage: 'question', ...questionCopy() };
  }

  const response = await prisma.response.findUnique({ where: { sessionId: session.id } });
  if (response?.isSubmitted) return { stage: 'done' };

  return {
    stage: 'message',
    choice: session.chosenOption,
    message: messageFor(session.chosenOption),
    draft: response?.partialPhone ?? '',
  };
}
