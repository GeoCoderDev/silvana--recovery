# qr-silvana

Web app descartable (Next.js App Router + TypeScript + Tailwind + Prisma/PostgreSQL), mobile-first, pensada para abrirse desde un QR.

## Arranque rápido

```bash
cp .env.example .env        # completa DATABASE_URL, SESSION_SECRET, SMTP_*, NOTIFY_EMAIL
npm install
npx prisma migrate deploy   # crea las tablas (o: npm run db:push)
npm run dev                 # http://localhost:3000
```

Producción: `npm run build && npm start`. El QR solo apunta a la URL pública.

> `SESSION_SECRET`: `openssl rand -base64 48`. `SMTP_APP_PASSWORD`: contraseña de aplicación de Google (requiere verificación en 2 pasos).

## Dónde vive cada cosa

```
app/
  page.tsx                  página estática, SIN secretos
  api/session|verify|choice|draft|submit|whatsapp/route.ts
components/                 Experience (máquina de estados) + screens/ + ui/
hooks/useDraftSync.ts       autoguardado progresivo (debounce 300 ms + AbortController + sendBeacon)
lib/
  validation.ts phone.ts types.ts        compartidos (sin secretos)
  client/                   fetch + localStorage (capa frontend del bloqueo)
  server/                   TODO lo sensible (importa 'server-only')
    env.ts db.ts signing.ts hamming.ts gate.ts state.ts messages.ts events.ts mailer.ts session.ts http.ts
prisma/schema.prisma        + migrations/…_init/migration.sql
sql/schema.sql              SQL equivalente
tests/                      hamming, saneado de teléfono, firma de cookies
```

## Zero-leak

- `TARGET_PHONE` y los mensajes solo se leen en `lib/server/*` (con `import 'server-only'`: si alguien los importa desde un componente cliente, el build falla).
- La pantalla 2 y 3 llegan por `/api/*` solo cuando la sesión (BD) está desbloqueada.
- El botón de WhatsApp apunta a `/api/whatsapp`, que registra el clic y redirige: el número no viaja al navegador hasta que ella toca el botón.
- La API solo responde "no coincide": nunca da pistas de cercanía.

Para comprobarlo tras el build: `grep -rl "961863783" .next/static` → sin resultados.

## Límite de intentos

- Servidor: 3 fallos por cookie firmada (`HttpOnly`, `SameSite=Lax`, `Secure` en producción) **y** 3 fallos por IP (ventana `IP_LOCK_WINDOW_HOURS`). Transacción con advisory locks de Postgres: peticiones paralelas no pueden colar intentos extra.
- Frontend: `localStorage` (`sv_gate_v1`) cierra la interfaz al instante.
- Si borra la cookie principal, se restaura la sesión con la cookie de elección (también firmada).

## Detrás de un proxy / CDN

La IP sale de `X-Forwarded-For` (primer valor). En Vercel/Cloudflare es fiable. Si lo despliegas detrás de un proxy propio, asegúrate de que sobrescriba ese header.

## Ver los datos

```sql
select created_at, event_type, ip, payload from activity_logs order by id desc limit 50;
select choice, partial_phone, phone, is_submitted, email_sent_at from responses;
```

## Nota sobre Prisma

El `schema.prisma` usa `engineType = "client"` (sin binario Rust) con `@prisma/adapter-pg`. Es la forma GA de Prisma ≥ 6.16 y evita descargar motores nativos al desplegar.
