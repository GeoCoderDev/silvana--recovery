import 'server-only';
import { z } from 'zod';

// Los strings vacíos del .env se tratan como "no definido".
const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

const intWithDefault = (def: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? Number(v) : def))
    .pipe(z.number().int().min(1).max(1000));

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  TARGET_PHONE: z.string().regex(/^\d{9}$/, 'TARGET_PHONE debe tener 9 dígitos'),
  WHATSAPP_COUNTRY_CODE: optionalString.transform((v) => v ?? '51'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET debe tener al menos 32 caracteres'),
  CLAVE_VISUALIZACION: optionalString,
  SMTP_USER: optionalString,
  SMTP_APP_PASSWORD: optionalString,
  NOTIFY_EMAIL: optionalString,
  COOKIE_SECURE: optionalString.transform((v) =>
    v === undefined ? process.env.NODE_ENV === 'production' : v.toLowerCase() !== 'false',
  ),
  SMTP_HOST: optionalString.transform((v) => v ?? 'smtp.gmail.com'),
  SMTP_PORT: intWithDefault(465),
  MAX_ATTEMPTS: intWithDefault(3),
  MAX_ATTEMPTS_PER_IP: intWithDefault(3),
  IP_LOCK_WINDOW_HOURS: intWithDefault(24),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    // No imprimimos valores, solo qué variable falla.
    throw new Error(`Configuración de entorno inválida -> ${problems}`);
  }
  cached = parsed.data;
  return cached;
}
