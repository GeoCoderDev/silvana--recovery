import 'server-only';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Singleton perezoso: la conexión se crea en la primera consulta (no al importar),
// así `next build` no necesita DATABASE_URL y el hot-reload de `next dev` no
// abre conexiones de más.
const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };

function client(): PrismaClient {
  if (globalForPrisma.__prisma) return globalForPrisma.__prisma;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL no está definida');
  const adapter = new PrismaPg({ connectionString, max: 5 });
  globalForPrisma.__prisma = new PrismaClient({ adapter });
  return globalForPrisma.__prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const c = client();
    const value = Reflect.get(c, prop, c);
    return typeof value === 'function' ? value.bind(c) : value;
  },
});
