import { Experience } from '@/components/Experience';

// Página 100% estática: no contiene ningún texto secreto ni el número.
// Todo lo sensible llega por /api/* únicamente después de validar en el servidor.
export default function Page() {
  return <Experience />;
}
