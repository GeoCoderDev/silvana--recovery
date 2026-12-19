// Tipos compartidos servidor <-> cliente. NO contienen secretos.

export type ChoiceValue = 'SI' | 'NO';

export type ClientState =
  | { stage: 'blocked' }
  | { stage: 'gate'; attemptsLeft: number }
  | { stage: 'question'; lead: string; question: string }
  | { stage: 'message'; choice: ChoiceValue; message: string; draft: string }
  | { stage: 'done' };

export type ApiResponse = {
  state: ClientState;
  /** Solo para animar el input cuando el número no pasó. */
  flash?: 'wrong';
};
