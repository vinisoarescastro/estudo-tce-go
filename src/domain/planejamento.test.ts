import seedJson from '../data/seed.json';
import { calcularRitmo } from './ritmo';
import { revisoesDoDia } from './revisions';
import { candidatos } from './recommend';
import { reduzir } from './actions';
import { criarDados } from './defaults';
import { essenciais } from './essencial';
import type { Seed, TopicoEstado } from './types';

const seed = seedJson as unknown as Seed; // B02: 253 conteúdos, 150 Urgentes e Altos
const HOJE = '2026-12-14';
const AGORA = Date.parse('2026-12-14T12:00:00Z');
const novo = () => criarDados(seed, HOJE, AGORA);
const estudado = (dia: string): TopicoEstado => ({ status: 'estudado', dominado: false, notas: '', revisoesFeitas: 0, concluidoEm: dia, ultimoEstudo: dia });

describe('planejamento da reta final', () => {
  test('foco no essencial: a meta passa a ser sobre os Urgentes e Altos', () => {
    const u = novo().user;
    expect(calcularRitmo(seed.topicos, u, HOJE).metaHoje).toBe(8);
    u.config.focoEssencial = true;
    u.config.retaFinalDias = 7;
    const r = calcularRitmo(seed.topicos, u, HOJE);
    expect(r).toMatchObject({ essencial: true, total: 150, dataAlvo: '2027-01-10', diasDisponiveis: 28, metaHoje: 6 });
  });

  test('folgas saem da conta e o dia de folga não tem meta', () => {
    const u = novo().user;
    u.config.folgas = ['2026-12-25', '2027-01-01'];
    expect(calcularRitmo(seed.topicos, u, HOJE)).toMatchObject({ diasCorridos: 32, diasDisponiveis: 30, folgaHoje: false });
    u.config.folgas = [HOJE];
    expect(calcularRitmo(seed.topicos, u, HOJE)).toMatchObject({ folgaHoje: true, metaHoje: null });
  });

  test('foco no essencial muda a ordem dentro da disciplina', () => {
    const u = novo().user;
    const d = 'lp';
    const doTema = seed.topicos.filter((t) => t.disciplinaId === d);
    const media = doTema.find((t) => t.prioridadePlanilha === 'Média')!;
    u.topicos = {};
    u.topicos[media.id] = { status: 'em_andamento', dominado: false, notas: '', revisoesFeitas: 0 };
    expect(candidatos(seed.topicos, u, d)[0].id).toBe(media.id);
    u.config.focoEssencial = true;
    expect(essenciais([candidatos(seed.topicos, u, d)[0]], u)).toHaveLength(1);
  });

  test('limite de revisões: maior prioridade primeiro, descontando as feitas hoje', () => {
    const d = novo();
    const urgente = seed.topicos.find((t) => t.prioridadePlanilha === 'Urgente')!;
    const media = seed.topicos.find((t) => t.prioridadePlanilha === 'Média')!;
    const alta = seed.topicos.find((t) => t.prioridadePlanilha === 'Alta')!;
    d.user.topicos = { [media.id]: estudado('2026-12-01'), [alta.id]: estudado('2026-12-10'), [urgente.id]: estudado('2026-12-12') };
    d.user.config.limiteRevisoes = 2;
    const antes = revisoesDoDia(seed.topicos, d.user, HOJE);
    expect(antes.lista.map((r) => r.topico.id)).toEqual([urgente.id, alta.id]);
    expect(antes.adiadas).toBe(1);
    const depois = reduzir(d, { t: 'revisao', topicoId: urgente.id }, { seed, agora: AGORA });
    expect(revisoesDoDia(seed.topicos, depois.user, HOJE).lista.map((r) => r.topico.id)).toEqual([alta.id]);
  });

  test('configuração: valores no padrão não são guardados e valores inválidos são recusados', () => {
    const ctx = { seed, agora: AGORA };
    const c = reduzir(novo(), { t: 'config', valor: { retaFinalDias: 3, focoEssencial: false, limiteRevisoes: 0, folgasSemana: [], folgas: [] } }, ctx).user.config;
    for (const k of ['retaFinalDias', 'focoEssencial', 'limiteRevisoes', 'folgasSemana', 'folgas']) expect(c).not.toHaveProperty(k);
    expect(() => reduzir(novo(), { t: 'config', valor: { folgasSemana: [0, 1, 2, 3, 4, 5, 6] } }, ctx)).toThrow();
    expect(() => reduzir(novo(), { t: 'config', valor: { retaFinalDias: 90 } }, ctx)).toThrow();
  });
});
