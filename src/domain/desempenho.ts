import type { Prova, RegistroQuestoes, Topico } from './types';

// Desempenho em questões (por conteúdo) e em simulados e provas discursivas.

const data = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);

export function erroQuestoes(q: Omit<RegistroQuestoes, 'id'>): string | null {
  if (!data(q.data)) return 'Data inválida.';
  if (!Number.isInteger(q.feitas) || q.feitas < 1 || q.feitas > 1000) return 'Informe de 1 a 1000 questões feitas.';
  if (!Number.isInteger(q.certas) || q.certas < 0 || q.certas > q.feitas) return 'Os acertos não podem passar do número de questões.';
  return null;
}

export function erroProva(p: Omit<Prova, 'id'>): string | null {
  if (!data(p.data)) return 'Data inválida.';
  if (!['simulado', 'redacao', 'estudo_caso'].includes(p.tipo)) return 'Tipo de prova inválido.';
  if (!(typeof p.maximo === 'number' && p.maximo > 0 && p.maximo <= 1000)) return 'Total inválido.';
  if (!(typeof p.nota === 'number' && p.nota >= 0 && p.nota <= p.maximo)) return 'A nota deve ficar entre zero e o total.';
  if (typeof p.notas !== 'string') return 'Anotação inválida.';
  return null;
}

export interface Acerto { feitas: number; certas: number; pct: number }

// Soma dos registros por chave (conteúdo, disciplina...). Chaves sem registro não aparecem.
export function acertosPor(questoes: RegistroQuestoes[], chave: (q: RegistroQuestoes) => string | undefined): Map<string, Acerto> {
  const m = new Map<string, Acerto>();
  for (const q of questoes) {
    const k = chave(q);
    if (!k) continue;
    const a = m.get(k) ?? { feitas: 0, certas: 0, pct: 0 };
    a.feitas += q.feitas;
    a.certas += q.certas;
    a.pct = a.certas / a.feitas;
    m.set(k, a);
  }
  return m;
}

/** Mínimo de questões para o percentual de um conteúdo dizer alguma coisa. */
export const MIN_QUESTOES = 5;

// Conteúdos com menor acerto (só os com questões suficientes e abaixo de `corte`), do pior para o melhor.
export function pontosFracos(topicos: Topico[], questoes: RegistroQuestoes[], corte = 0.7): { topico: Topico; acerto: Acerto }[] {
  const porTop = acertosPor(questoes, (q) => q.topicoId);
  return topicos
    .flatMap((topico) => {
      const acerto = porTop.get(topico.id);
      return acerto && acerto.feitas >= MIN_QUESTOES && acerto.pct < corte ? [{ topico, acerto }] : [];
    })
    .sort((a, b) => a.acerto.pct - b.acerto.pct || b.acerto.feitas - a.acerto.feitas);
}
