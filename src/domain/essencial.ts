import type { Prioridade, Topico, UserData } from './types';
import { contar, type Contagem } from './progress';
import { prioridadeTopico } from './cycle';

// "Essencial" = conteúdos de prioridade Urgente ou Alta. Vale a prioridade efetiva da conta:
// a que a pessoa definiu ou, sem isso, a da planilha. É estratégica, não oficial.

export const PRIORIDADES_ESSENCIAIS: Prioridade[] = ['Urgente', 'Alta'];

export function ehEssencial(t: Topico, user: UserData): boolean {
  return PRIORIDADES_ESSENCIAIS.includes(prioridadeTopico(t, user));
}

export function essenciais(topicos: Topico[], user: UserData): Topico[] {
  return topicos.filter((t) => ehEssencial(t, user));
}

export function contarEssencial(topicos: Topico[], user: UserData): Contagem {
  return contar(essenciais(topicos, user), user);
}
