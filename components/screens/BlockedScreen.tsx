import { Card, Title } from '@/components/ui/Card';

export function BlockedScreen() {
  return (
    <Card>
      <div aria-hidden className="mb-4 text-center text-4xl opacity-90">
        🔒
      </div>
      <Title>Esta puerta se cerró</Title>
      <p className="mx-auto mt-5 max-w-[22rem] text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">
        Se agotaron los intentos y desde este dispositivo ya no se puede volver a probar.
      </p>
      <p className="mx-auto mt-4 max-w-[22rem] text-balance text-center text-[0.95rem] leading-relaxed text-blush-200/80">
        Si de verdad eres Silvana y algo salió mal, ya sabes dónde encontrarme 😉
      </p>
    </Card>
  );
}
