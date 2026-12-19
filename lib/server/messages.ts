import 'server-only';
import type { ChoiceValue } from '@/lib/types';
import { getEnv } from './env';

// Todo el texto "secreto" vive SOLO aquí (módulo server-only: si alguien lo
// importa desde un componente cliente, el build falla).

export function questionCopy(): { lead: string; question: string } {
  const { TARGET_PHONE } = getEnv();
  return {
    lead: 'En realidad tengo 2 mensajes distintos para ti, pero solo puedes ver 1 😁. Depende de esta pregunta:',
    question: `Mi número correcto es ${TARGET_PHONE}, ¿lo anoté bien el otro día?`,
  };
}

const MESSAGES: Record<ChoiceValue, string> = {
  SI: 'Considerando que aún no me llega tu mensaje, no me imagino cuánto debes haberte estado resistiendo para escribirle al chico guapo que conociste el otro día… tu futuro esposo 🫣. Tal vez debí tomar la iniciativa y anotar tu número yo. Déjalo aquí abajo, dale a enviar y yo te escribo.',
  NO: 'Hola Silvana, ese día andaba tan desconcentrado por esa sonrisa tuya que seguro me equivoqué en algún número por ahí jajaja, pero bueno tienes solución, coloca tu número aquí abajo y tu futuro esposo te enviará el primer mensaje por haberse equivocado 🫣.',
};

export function messageFor(choice: ChoiceValue): string {
  return MESSAGES[choice];
}

export function otherChoice(choice: ChoiceValue): ChoiceValue {
  return choice === 'SI' ? 'NO' : 'SI';
}
