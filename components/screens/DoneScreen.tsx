import { Card, Title } from '@/components/ui/Card';

export function DoneScreen() {
  return (
    <Card>
      <div aria-hidden className="mb-3 text-center text-5xl animate-beat">
        💌
      </div>
      <Title>¡Recibido!</Title>
      <p className="mx-auto mt-5 max-w-[22rem] text-balance text-center text-[0.98rem] leading-relaxed text-blush-200/85">
        Tu número ya llegó a buen puerto. Prepárate, Silvana: tu futuro esposo te escribirá muy pronto 😌
      </p>
      <p className="mx-auto mt-3 max-w-[22rem] text-balance text-center text-[0.98rem] leading-relaxed text-blush-200/85">
        Y esta vez lo anoto bien, lo prometo 🫣
      </p>

      <div className="mt-8 text-center">
        <a
          href="/api/whatsapp"
          target="_blank"
          rel="noopener noreferrer"
          className="link-quiet"
        >
          ¿No quieres esperar? Escríbeme tú por WhatsApp
        </a>
      </div>
    </Card>
  );
}
