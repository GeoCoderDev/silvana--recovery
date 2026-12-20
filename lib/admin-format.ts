// Helpers de formato para el visualizador (puros, sin secretos).

export type Tone = 'info' | 'good' | 'bad' | 'gold' | 'muted';

const dtf = new Intl.DateTimeFormat('es-PE', {
  timeZone: 'America/Lima',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

/** "19 dic 17:41:13" en hora de Lima. */
export function formatLima(d: Date): string {
  return dtf.format(d).replace(',', '');
}

/** "+12 s", "+3 min 5 s", "+2 h 4 min". */
export function formatDelta(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `+${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `+${m} min ${s % 60} s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `+${h} h ${m % 60} min`;
  return `+${Math.floor(h / 24)} d ${h % 24} h`;
}

export function describeDevice(ua: string | null): { label: string; bot: boolean } {
  if (!ua) return { label: 'Desconocido', bot: false };
  const bot = /bot|crawler|spider|preview|facebookexternalhit|slack|whatsapp|telegram|curl|wget/i.test(ua);
  let os = 'Otro';
  if (/iPhone/.test(ua)) os = 'iPhone';
  else if (/iPad/.test(ua)) os = 'iPad';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'Mac';
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  let browser = 'Navegador';
  if (/EdgA?\/|Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
  else if (/FxiOS|Firefox/.test(ua)) browser = 'Firefox';
  else if (/CriOS|Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  return { label: `${os} · ${browser}`, bot };
}

type Payload = Record<string, unknown>;
const asObj = (p: unknown): Payload => (p && typeof p === 'object' && !Array.isArray(p) ? (p as Payload) : {});
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
const yesNo = (c: unknown) => (c === 'SI' ? 'Sí' : c === 'NO' ? 'No' : String(c ?? '?'));

export function describeEvent(type: string, payload: unknown): { title: string; detail?: string; tone: Tone } {
  const p = asObj(payload);
  switch (type) {
    case 'PAGE_OPENED': {
      const detail = [str(p.tz), p.vw && p.vh ? `pantalla ${p.vw}×${p.vh}` : undefined, str(p.lang)]
        .filter(Boolean)
        .join(' · ');
      return { title: p.returning ? 'Volvió a abrir el link' : 'Abrió el link del QR', detail, tone: 'info' };
    }
    case 'PHONE_CHECK_ATTEMPT': {
      const ok = p.success === true;
      const cost = typeof p.distance === 'number' ? p.distance : 0;
      const d =
        p.kind === 'blocks'
          ? ` (bloques reordenados o repetidos${cost > 0 ? ` + ${cost} cambio${cost === 1 ? '' : 's'}` : ''})`
          : cost > 0
            ? ` (${cost} cambio${cost === 1 ? '' : 's'} de diferencia)`
            : '';
      return {
        title: ok ? 'Probó la clave y acertó' : 'Probó la clave y falló',
        detail: `Ingresó ${str(p.phone) ?? '?'}${d}`,
        tone: ok ? 'good' : 'bad',
      };
    }
    case 'ACCESS_BLOCKED':
      return {
        title: 'Acceso bloqueado',
        detail: p.reason === 'ip' ? 'Por límite de intentos de su IP' : 'Agotó los intentos (cookie)',
        tone: 'bad',
      };
    case 'CHOICE_SELECTED':
      return p.ignored
        ? {
            title: 'Intentó cambiar su elección',
            detail: `Pidió ${yesNo(p.requested)}, se mantuvo ${yesNo(p.enforced)}`,
            tone: 'muted',
          }
        : { title: `Eligió ${yesNo(p.choice)}`, detail: `Quedó bloqueada la opción ${yesNo(p.lockedOption)}`, tone: 'info' };
    case 'PHONE_DRAFT_UPDATED':
      return { title: 'Escribiendo su número', detail: `${str(p.partial) ?? ''} (${p.length ?? 0}/9)`, tone: 'muted' };
    case 'PHONE_SUBMITTED':
      return { title: 'Envió su número', detail: str(p.phone), tone: 'gold' };
    case 'WHATSAPP_CLICKED':
      return { title: 'Tocó el botón de WhatsApp', tone: 'gold' };
    default:
      return { title: type, tone: 'muted' };
  }
}
