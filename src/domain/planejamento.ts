import type { Config } from './types';
import { parseDia } from './util';

// Opções de planejamento: dias antes da prova para revisar, foco no essencial, limite de revisões e folgas.

/** Dias antes da prova em que o conteúdo deve estar terminado, quando a pessoa não escolhe outro número. */
export const RETA_FINAL_DIAS = 3;

export const retaFinalDe = (c: Config): number => c.retaFinalDias ?? RETA_FINAL_DIAS;

export function ehFolga(c: Config, dia: string): boolean {
  return !!c.folgas?.includes(dia) || !!c.folgasSemana?.includes(parseDia(dia).getDay());
}

const inteiro = (n: unknown, min: number, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;

export function errosPlanejamento(c: Config): string[] {
  const erros: string[] = [];
  if (c.retaFinalDias !== undefined && !inteiro(c.retaFinalDias, 0, 60)) erros.push('A reta final deve ter entre 0 e 60 dias.');
  if (c.limiteRevisoes !== undefined && !inteiro(c.limiteRevisoes, 0, 200)) erros.push('O limite de revisões por dia deve ficar entre 0 (sem limite) e 200.');
  if (c.focoEssencial !== undefined && typeof c.focoEssencial !== 'boolean') erros.push('Opção de foco no essencial inválida.');
  const semana = c.folgasSemana;
  if (semana !== undefined && (!Array.isArray(semana) || semana.some((d) => !inteiro(d, 0, 6)) || new Set(semana).size > 6))
    erros.push('Deixe pelo menos um dia da semana para estudar.');
  const datas = c.folgas;
  if (datas !== undefined && (!Array.isArray(datas) || datas.length > 200 || datas.some((d) => typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d))))
    erros.push('Datas de folga inválidas.');
  return erros;
}

// Tira da configuração as opções que estão no padrão (e ordena as folgas), para haver uma só forma de dizer cada coisa.
export function normalizarConfig(c: Config): Config {
  const n = { ...c };
  if (n.retaFinalDias === undefined || n.retaFinalDias === RETA_FINAL_DIAS) delete n.retaFinalDias;
  if (!n.focoEssencial) delete n.focoEssencial;
  if (!n.limiteRevisoes) delete n.limiteRevisoes;
  if (n.folgasSemana?.length) n.folgasSemana = [...new Set(n.folgasSemana)].sort();
  else delete n.folgasSemana;
  if (n.folgas?.length) n.folgas = [...new Set(n.folgas)].sort();
  else delete n.folgas;
  return n;
}
