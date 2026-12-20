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

## Qué números acepta la clave

El número real son 3 bloques (`961 863 783`). Se acepta un intento si, a partir del real:
- cambió hasta **2 dígitos** (o intercambió dos dígitos vecinos), o
- armó el número con **los mismos bloques en otro orden o repetidos** (`961 783 863`, `783 961 863`, `961 961 783`), y además tiene hasta 2 cambios de dígitos (`983 783 863`).

Son ~78 mil números de mil millones (0,008 %): adivinar a ciegas sigue siendo inviable. La lógica está en `lib/server/phone-match.ts` y se prueba con `npm test`. En el visualizador, cada intento acertado indica el tipo (exacto, error de dígitos o bloques reordenados).

## Límite de intentos

- Servidor: 3 fallos por cookie firmada (`HttpOnly`, `SameSite=Lax`, `Secure` en producción) **y** 3 fallos por IP (ventana `IP_LOCK_WINDOW_HOURS`). Transacción con advisory locks de Postgres: peticiones paralelas no pueden colar intentos extra.
- Frontend: `localStorage` (`sv_gate_v1`) cierra la interfaz al instante.
- Si borra la cookie principal, se restaura la sesión con la cookie de elección (también firmada).

## Detrás de un proxy / CDN

La IP sale de `X-Forwarded-For` (primer valor). En Vercel/Cloudflare es fiable. Si lo despliegas detrás de un proxy propio, asegúrate de que sobrescriba ese header.

## Visualizador privado (`/visualizador`)

Panel solo para ti: lista cada visitante con fecha, IP, dispositivo, claves probadas, elección, número (enviado o borrador) y su **línea de tiempo completa en orden**, con los segundos entre acciones. Los borradores del número se agrupan (`9 → 98 → 98346`). La pestaña "Todas las acciones" muestra todo mezclado, más reciente o más antiguo primero. Hora de Lima.

- Entras con la clave de `CLAVE_VISUALIZACION` (variable de entorno). Si cambias la clave, las sesiones abiertas se cierran solas.
- Sesión de 12 h con cookie `HttpOnly` firmada. Máx. 5 fallos por IP cada 15 min (tabla `admin_attempts`).
- Los datos se renderizan en el servidor: sin la cookie, el HTML no trae nada.
- Si ya tenías las tablas creadas, ejecuta una vez `sql/002_admin_attempts.sql` (o `npx prisma migrate deploy`).

## Ver los datos

```sql
select created_at, event_type, ip, payload from activity_logs order by id desc limit 50;
select choice, partial_phone, phone, is_submitted, email_sent_at from responses;
```

## Nota sobre Prisma

El `schema.prisma` usa `engineType = "client"` (sin binario Rust) con `@prisma/adapter-pg`. Es la forma GA de Prisma ≥ 6.16 y evita descargar motores nativos al desplegar.
