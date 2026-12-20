import 'server-only';
import type { Prisma } from '@prisma/client';
import type { Tone } from '@/lib/admin-format';
import { prisma } from './db';
import { getEnv } from './env';
import { isValidAdmin } from './signing';

export const ADMIN_COOKIE = 'sv_admin';
export const ADMIN_TTL_MS = 12 * 60 * 60 * 1000; // 12 h
export const ADMIN_MAX_FAILS = 5; // fallos por IP...
export const ADMIN_FAIL_WINDOW_MS = 15 * 60 * 1000; // ...en 15 min

export function isAdminToken(raw: string | undefined): boolean {
  const { SESSION_SECRET, CLAVE_VISUALIZACION } = getEnv();
  if (!CLAVE_VISUALIZACION) return false;
  return isValidAdmin(SESSION_SECRET, CLAVE_VISUALIZACION, raw);
}

export type SessionFull = Prisma.SessionGetPayload<{ include: { response: true; logs: true } }>;
export type LogRow = SessionFull['logs'][number];

export type Visitor = {
  /** Número correlativo del visitante (1 = el primero que entró). */
  n: number;
  s: SessionFull;
  status: { label: string; tone: Tone };
  lastActivity: Date;
};

export type AdminData = {
  visitors: Visitor[]; // ordenados del más antiguo al más nuevo
  stats: {
    total: number;
    unlocked: number;
    blocked: number;
    si: number;
    no: number;
    submitted: number;
    emailSent: number;
    draftOnly: number;
    whatsapp: number;
  };
  maxAttempts: number;
  generatedAt: Date;
};

function statusOf(s: SessionFull): Visitor['status'] {
  if (s.response?.isSubmitted) return { label: 'Envió su número', tone: 'gold' };
  if (s.chosenOption) return { label: `Eligió ${s.chosenOption === 'SI' ? 'Sí' : 'No'}, sin enviar`, tone: 'info' };
  if (s.isUnlocked) return { label: 'Desbloqueó, sin elegir', tone: 'info' };
  if (s.isBlocked) return { label: 'Bloqueado', tone: 'bad' };
  if (s.attemptsUsed > 0) return { label: 'Probando la clave', tone: 'muted' };
  return { label: 'Solo abrió el link', tone: 'muted' };
}

/** Carga visitantes con TODAS sus acciones (en orden cronológico). */
export async function loadAdminData(): Promise<AdminData> {
  const sessions = await prisma.session.findMany({
    orderBy: { createdAt: 'asc' },
    take: 500,
    include: { response: true, logs: { orderBy: { id: 'asc' }, take: 1000 } },
  });

  const visitors: Visitor[] = sessions.map((s, i) => ({
    n: i + 1,
    s,
    status: statusOf(s),
    lastActivity: s.logs.length ? s.logs[s.logs.length - 1].createdAt : s.lastSeenAt,
  }));

  const count = (pred: (v: Visitor) => boolean) => visitors.filter(pred).length;
  return {
    visitors,
    stats: {
      total: visitors.length,
      unlocked: count((v) => v.s.isUnlocked),
      blocked: count((v) => v.s.isBlocked && !v.s.isUnlocked),
      si: count((v) => v.s.chosenOption === 'SI'),
      no: count((v) => v.s.chosenOption === 'NO'),
      submitted: count((v) => v.s.response?.isSubmitted === true),
      emailSent: count((v) => v.s.response?.emailSentAt != null),
      draftOnly: count(
        (v) => !v.s.response?.isSubmitted && (v.s.response?.partialPhone ?? '').length > 0,
      ),
      whatsapp: visitors.reduce(
        (acc, v) => acc + v.s.logs.filter((l) => l.eventType === 'WHATSAPP_CLICKED').length,
        0,
      ),
    },
    maxAttempts: getEnv().MAX_ATTEMPTS,
    generatedAt: new Date(),
  };
}
