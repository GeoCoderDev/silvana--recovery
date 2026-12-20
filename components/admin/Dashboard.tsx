import Link from 'next/link';
import type { AdminData, LogRow, Visitor } from '@/lib/server/admin';
import { describeDevice, describeEvent, formatDelta, formatLima, type Tone } from '@/lib/admin-format';
import { AdminControls } from './Controls';

const DOT: Record<Tone, string> = {
  info: 'bg-sky-300',
  good: 'bg-emerald-400',
  bad: 'bg-rose-400',
  gold: 'bg-gold-300',
  muted: 'bg-blush-200/40',
};
const BADGE: Record<Tone, string> = {
  info: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
  good: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  bad: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
  gold: 'border-gold-300/40 bg-gold-300/10 text-gold-200',
  muted: 'border-blush-200/15 bg-white/5 text-blush-200/60',
};

type Props = { data: AdminData; vista: 'visitantes' | 'timeline'; orden: 'asc' | 'desc' };

export function Dashboard({ data, vista, orden }: Props) {
  const { stats } = data;
  const href = (v: string, o: string) => `/visualizador?vista=${v}&orden=${o}`;
  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm transition ${
      active ? 'bg-gold-300/15 text-gold-200 ring-1 ring-gold-300/40' : 'text-blush-200/60 hover:text-blush-100'
    }`;

  return (
    <div className="w-full max-w-4xl animate-fade-in">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="title-gold font-display text-4xl font-semibold italic">Visualizador</h1>
          <p className="mt-1 text-xs text-blush-200/50">Actualizado {formatLima(data.generatedAt)} (hora de Lima)</p>
        </div>
        <AdminControls />
      </header>

      <section className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Visitantes" value={stats.total} />
        <Stat label="Desbloquearon" value={stats.unlocked} />
        <Stat label="Bloqueados" value={stats.blocked} tone="bad" />
        <Stat label="Eligieron" value={`${stats.si} Sí · ${stats.no} No`} />
        <Stat label="Enviaron número" value={stats.submitted} tone="gold" />
        <Stat label="Número sin enviar" value={stats.draftOnly} />
        <Stat label="Correos enviados" value={stats.emailSent} />
        <Stat label="Clics WhatsApp" value={stats.whatsapp} />
      </section>

      <nav className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          <Link href={href('visitantes', orden)} className={tab(vista === 'visitantes')}>
            Por visitante
          </Link>
          <Link href={href('timeline', orden)} className={tab(vista === 'timeline')}>
            Todas las acciones
          </Link>
        </div>
        <Link
          href={href(vista, orden === 'desc' ? 'asc' : 'desc')}
          className="text-xs text-blush-200/60 underline decoration-blush-200/20 underline-offset-4 hover:text-blush-100"
        >
          Orden: {orden === 'desc' ? 'más reciente primero' : 'más antiguo primero'} (cambiar)
        </Link>
      </nav>

      {data.visitors.length === 0 ? (
        <p className="glass rounded-3xl p-8 text-center text-sm text-blush-200/70">Todavía no entró nadie.</p>
      ) : vista === 'visitantes' ? (
        <Visitors data={data} orden={orden} />
      ) : (
        <GlobalTimeline data={data} orden={orden} />
      )}
    </div>
  );
}

function Stat({ label, value, tone = 'muted' }: { label: string; value: number | string; tone?: Tone }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <p className="text-[0.68rem] uppercase tracking-[0.16em] text-blush-200/50">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${tone === 'gold' ? 'text-gold-200' : tone === 'bad' ? 'text-rose-300' : 'text-blush-50'}`}>
        {value}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- Por visitante

function Visitors({ data, orden }: { data: AdminData; orden: 'asc' | 'desc' }) {
  const list = orden === 'desc' ? [...data.visitors].reverse() : data.visitors;
  return (
    <div className="space-y-3">
      {list.map((v, i) => (
        <VisitorCard key={v.s.id} v={v} maxAttempts={data.maxAttempts} defaultOpen={i === 0} />
      ))}
    </div>
  );
}

function VisitorCard({ v, maxAttempts, defaultOpen }: { v: Visitor; maxAttempts: number; defaultOpen: boolean }) {
  const { s } = v;
  const device = describeDevice(s.userAgent);
  const phone = s.response?.phone ?? s.response?.partialPhone ?? '';
  const phoneSent = s.response?.isSubmitted === true;
  const attemptsTried = s.logs.filter((l) => l.eventType === 'PHONE_CHECK_ATTEMPT');

  return (
    <details open={defaultOpen} className="group glass rounded-3xl">
      <summary className="flex cursor-pointer list-none flex-col gap-2 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-block text-blush-200/50 transition-transform group-open:rotate-90">›</span>
            <span className="whitespace-nowrap font-display text-xl font-semibold italic text-gold-200">Visitante #{v.n}</span>
            <span className="text-xs text-blush-200/55">{formatLima(s.createdAt)}</span>
          </div>
          <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs ${BADGE[v.status.tone]}`}>{v.status.label}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 text-xs text-blush-200/60">
          <span>
            {device.label}
            {device.bot ? ' (¿bot?)' : ''}
          </span>
          <span className="font-mono">{s.ip}</span>
          {phone && (
            <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-blush-50">
              {phoneSent ? 'Número' : 'Borrador'} {phone}
            </span>
          )}
        </div>
      </summary>

      <div className="border-t border-white/5 px-5 pb-5 pt-4">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
          <Field k="Primera visita" v={formatLima(s.createdAt)} />
          <Field k="Última actividad" v={formatLima(v.lastActivity)} />
          <Field k="Intentos de clave" v={`${s.attemptsUsed} de ${maxAttempts}${s.isBlocked && !s.isUnlocked ? ' (bloqueado)' : ''}`} />
          <Field
            k="Claves probadas"
            v={
              attemptsTried.length === 0
                ? '—'
                : attemptsTried
                    .map((l) => {
                      const p = (l.payload ?? {}) as { phone?: string; success?: boolean };
                      return `${p.phone ?? '?'} ${p.success ? '✓' : '✗'}`;
                    })
                    .join(' · ')
            }
            mono
          />
          <Field
            k="Elección"
            v={s.chosenOption ? `${s.chosenOption === 'SI' ? 'Sí' : 'No'} (bloqueó ${s.lockedOption === 'SI' ? 'Sí' : 'No'})` : '—'}
          />
          <Field k={phoneSent ? 'Número enviado' : 'Número (borrador)'} v={phone || '—'} mono />
          <Field
            k="Correo de aviso"
            v={s.response?.emailSentAt ? formatLima(s.response.emailSentAt) : phoneSent ? 'No se pudo enviar' : '—'}
          />
          <Field k="Dispositivo" v={s.userAgent ?? '—'} small />
        </dl>

        <h3 className="mb-3 mt-6 text-xs uppercase tracking-[0.18em] text-gold-300/80">Línea de tiempo</h3>
        <VisitorTimeline logs={s.logs} />
      </div>
    </details>
  );
}

function Field({ k, v, mono, small }: { k: string; v: string; mono?: boolean; small?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.68rem] uppercase tracking-[0.14em] text-blush-200/45">{k}</dt>
      <dd className={`mt-0.5 break-words text-blush-50 ${mono ? 'font-mono' : ''} ${small ? 'text-[0.7rem] text-blush-200/60' : ''}`}>{v}</dd>
    </div>
  );
}

type Item = { kind: 'event'; log: LogRow } | { kind: 'drafts'; logs: LogRow[] };

/** Junta los borradores consecutivos del número en una sola entrada. */
function group(logs: LogRow[]): Item[] {
  const out: Item[] = [];
  for (const l of logs) {
    const last = out[out.length - 1];
    if (l.eventType === 'PHONE_DRAFT_UPDATED') {
      if (last?.kind === 'drafts') last.logs.push(l);
      else out.push({ kind: 'drafts', logs: [l] });
    } else out.push({ kind: 'event', log: l });
  }
  return out;
}

function VisitorTimeline({ logs }: { logs: LogRow[] }) {
  const items = group(logs);
  if (items.length === 0) return <p className="text-sm text-blush-200/50">Sin acciones registradas.</p>;

  let prevEnd: Date | null = null;
  return (
    <ol className="relative space-y-3.5 border-l border-white/10 pl-5">
      {items.map((it, i) => {
        const first = it.kind === 'event' ? it.log : it.logs[0];
        const last = it.kind === 'event' ? it.log : it.logs[it.logs.length - 1];
        const delta = prevEnd ? formatDelta(first.createdAt.getTime() - prevEnd.getTime()) : null;
        prevEnd = last.createdAt;

        if (it.kind === 'drafts') {
          const values = it.logs.map((l) => String(((l.payload ?? {}) as { partial?: string }).partial ?? ''));
          return (
            <li key={`d${i}`} className="relative">
              <span className={`absolute -left-[1.62rem] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-wine-900 ${DOT.muted}`} />
              <Row time={formatLima(first.createdAt)} delta={delta}>
                <p className="text-sm text-blush-50">
                  Escribiendo su número <span className="text-blush-200/50">· {it.logs.length} cambio{it.logs.length === 1 ? '' : 's'}</span>
                </p>
                <p className="mt-1.5 flex flex-wrap gap-1.5">
                  {values.map((val, j) => (
                    <span
                      key={j}
                      className={`rounded-md px-1.5 py-0.5 font-mono text-xs ${j === values.length - 1 ? 'bg-gold-300/15 text-gold-200' : 'bg-white/5 text-blush-200/65'}`}
                    >
                      {val || '(vacío)'}
                    </span>
                  ))}
                </p>
                {it.logs.length > 1 && (
                  <p className="mt-1 text-xs text-blush-200/40">hasta {formatLima(last.createdAt)}</p>
                )}
              </Row>
            </li>
          );
        }

        const d = describeEvent(it.log.eventType, it.log.payload);
        return (
          <li key={it.log.id} className="relative">
            <span className={`absolute -left-[1.62rem] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-wine-900 ${DOT[d.tone]}`} />
            <Row time={formatLima(it.log.createdAt)} delta={delta}>
              <p className="text-sm text-blush-50">{d.title}</p>
              {d.detail && <p className="mt-0.5 break-words font-mono text-xs text-blush-200/65">{d.detail}</p>}
            </Row>
          </li>
        );
      })}
    </ol>
  );
}

function Row({ time, delta, children }: { time: string; delta: string | null; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-0.5 flex items-center gap-2 text-[0.7rem] tabular-nums text-blush-200/45">
        <span>{time}</span>
        {delta && <span className="rounded bg-white/5 px-1.5 py-px text-blush-200/55">{delta}</span>}
      </p>
      {children}
    </div>
  );
}

// ------------------------------------------------------------ Todas las acciones

function GlobalTimeline({ data, orden }: { data: AdminData; orden: 'asc' | 'desc' }) {
  const rows = data.visitors
    .flatMap((v) => v.s.logs.map((log) => ({ n: v.n, log })))
    .sort((a, b) => a.log.createdAt.getTime() - b.log.createdAt.getTime() || a.log.id - b.log.id);
  if (orden === 'desc') rows.reverse();
  const shown = rows.slice(0, 1500);

  return (
    <div className="glass overflow-hidden rounded-3xl">
      <ul className="divide-y divide-white/5">
        {shown.map(({ n, log }) => {
          const d = describeEvent(log.eventType, log.payload);
          return (
            <li key={log.id} className="flex items-start gap-3 px-4 py-3">
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[d.tone]}`} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-blush-50">
                  <span className="rounded-md bg-white/8 px-1.5 py-px font-mono text-xs text-gold-200">#{n}</span>
                  {d.title}
                </p>
                {d.detail && <p className="mt-0.5 break-words font-mono text-xs text-blush-200/65">{d.detail}</p>}
                <p className="mt-0.5 text-[0.7rem] tabular-nums text-blush-200/40">
                  {formatLima(log.createdAt)} · <span className="font-mono">{log.ip}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > shown.length && (
        <p className="border-t border-white/5 px-4 py-3 text-center text-xs text-blush-200/50">
          Mostrando {shown.length} de {rows.length} acciones.
        </p>
      )}
    </div>
  );
}
