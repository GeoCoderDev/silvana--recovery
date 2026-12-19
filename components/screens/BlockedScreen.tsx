import { Card, Title } from '@/components/ui/Card';

export function BlockedScreen() {
  return (
    <Card>
      <Title>Esta puerta se cerró</Title>

      <p className="mx-auto mt-5 max-w-[22rem] text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">
        Se agotaron los intentos y desde este dispositivo ya no se puede volver a probar.
      </p>

      <div aria-hidden className="mx-auto my-7 h-px w-16 bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

      <p className="mx-auto max-w-[22rem] text-balance text-center font-display text-[1.3rem] font-medium italic leading-[1.5] text-blush-100">
        Si de verdad eres Silvana y algo salió mal, ya sabes dónde encontrarme: el mismo lugar, el
        mismo día de la semana, a la misma hora.
      </p>
      <p className="mx-auto mt-4 max-w-[20rem] text-balance text-center text-[0.9rem] leading-relaxed text-blush-200/70">
        Esta semana no podré, así que te espero a partir de la próxima.
      </p>
      <p className="mt-5 text-center text-xs uppercase tracking-[0.28em] text-gold-300/80">
        Hacia las 8 p. m.
      </p>

      <div aria-hidden className="mx-auto my-6 h-px w-10 bg-gradient-to-r from-transparent via-gold-400/40 to-transparent" />

      <p className="mx-auto max-w-[20rem] text-balance text-center font-display text-[1.05rem] italic leading-relaxed text-blush-200/70">
        Eso sí: este martes no podré. Cuenta desde la semana siguiente.
      </p>
    </Card>
  );
}
