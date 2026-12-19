import { z } from 'zod';

/** Número completo: exactamente 9 dígitos. */
export const phoneSchema = z.string().regex(/^\d{9}$/, 'El número debe tener 9 dígitos');

/** Borrador: de 0 a 9 dígitos. */
export const draftSchema = z.object({
  phone: z.string().regex(/^\d{0,9}$/),
  /** Marca de orden creciente del cliente (ms). */
  seq: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

export const verifySchema = z.object({ phone: phoneSchema });

export const choiceSchema = z.object({ choice: z.enum(['SI', 'NO']) });

export const submitSchema = z.object({ phone: phoneSchema });

export const initSchema = z
  .object({
    tz: z.string().max(64).optional(),
    vw: z.number().int().min(0).max(10000).optional(),
    vh: z.number().int().min(0).max(10000).optional(),
    lang: z.string().max(32).optional(),
  })
  .optional();
