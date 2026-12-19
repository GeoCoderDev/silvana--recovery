import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import type { ZodType } from 'zod';

export type Ctx = { ip: string; userAgent: string | null };

export function getCtx(req: NextRequest): Ctx {
  const xff = req.headers.get('x-forwarded-for');
  const ip =
    (xff ? xff.split(',')[0].trim() : null) ||
    req.headers.get('x-real-ip') ||
    'unknown';
  const ua = req.headers.get('user-agent');
  return { ip: ip.slice(0, 64), userAgent: ua ? ua.slice(0, 400) : null };
}

/** Defensa extra contra CSRF: si hay Origin debe ser el mismo host. */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/** Lee y valida el JSON del body (máx. ~4 KB). */
export async function readJson<T>(
  req: NextRequest,
  schema: ZodType<T>,
): Promise<{ ok: true; data: T } | { ok: false; res: NextResponse }> {
  let raw: unknown = undefined;
  try {
    const text = await req.text();
    if (text.length > 4096) return { ok: false, res: fail(413, 'too_large') };
    raw = text ? JSON.parse(text) : undefined;
  } catch {
    return { ok: false, res: fail(400, 'bad_json') };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, res: fail(400, 'invalid') };
  return { ok: true, data: parsed.data };
}
