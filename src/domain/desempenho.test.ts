import seedJson from '../data/seed.json';
import { reduzir, type Acao } from './actions';
import { criarDados } from './defaults';
import { calcularRitmo } from './ritmo';
import { revisoesDevidas } from './revisions';
import { pontosFracos } from './desempenho';
import { validarAppData } from './validate';
import type { AppData, Seed } from './types';

const seed = seedJson as unknown as Seed; // B02
const HOJE = '2026-12-14';
const AGORA = Date.parse('2026-12-14T12:00:00Z');
const ctx = { seed, agora: AGORA };
const novo = () => {
  const d = criarDados(seed, HOJE, AGORA);
  d.user.topicos = {};
  return d;
};
const fazer = (d: AppData, ...acoes: Acao[]) => acoes.reduce((x, a) => reduzir(x, a, ctx), d);
const ids = seed.topicos.slice(0, 3).map((t) => t.id);

describe('triagem', () => {
  test('"já sei" conta como concluído, sem entrar no ritmo nem gerar revisão', () => {
    const d = fazer(novo(), { t: 'triagem', topicoIds: ids, valor: 'sei' });
    const r = calcularRitmo(seed.topicos, d.user, HOJE);
    expect(r).toMatchObject({ concluidos: 3, concluidosHoje: 0, atualDia: 0, historicoDias: 0 });
    expect(revisoesDevidas(seed.topicos, d.user, '2027-01-10')).toEqual([]);
  });

  test('desfazer volta para não iniciado e não mexe no que foi concluído estudando', () => {
    let d = fazer(novo(), { t: 'triagem', topicoIds: [ids[0]], valor: 'sei' }, { t: 'status', topicoId: ids[1], status: 'estudado' });
    d = fazer(d, { t: 'triagem', topicoIds: ids.slice(0, 2), valor: 'ver' });
    expect(d.user.topicos[ids[0]]).toMatchObject({ status: 'nao_iniciado', triagem: 'ver' });
    expect(d.user.topicos[ids[1]]).toMatchObject({ status: 'estudado' });
    expect(d.user.topicos[ids[1]].triagem).toBeUndefined();
  });
});

describe('questões e provas', () => {
  test('pontos fracos: só com questões suficientes e abaixo de 70%', () => {
    const q = (topicoId: string, feitas: number, certas: number): Acao => ({ t: 'questoesRegistrar', topicoId, data: HOJE, feitas, certas });
    const d = fazer(novo(), q(ids[0], 10, 4), q(ids[1], 10, 9), q(ids[2], 2, 0));
    expect(pontosFracos(seed.topicos, d.user.questoes).map((x) => x.topico.id)).toEqual([ids[0]]);
    expect(() => fazer(novo(), q(ids[0], 5, 6))).toThrow();
  });

  test('o B02 aceita Estudo de Caso e recusa Redação', () => {
    const p = (tipo: 'estudo_caso' | 'redacao'): Acao => ({ t: 'provaSalvar', data: HOJE, tipo, nota: 60, maximo: 100, notas: '' });
    expect(fazer(novo(), p('estudo_caso')).user.provas).toHaveLength(1);
    expect(() => fazer(novo(), p('redacao'))).toThrow();
  });

  test('backup antigo, sem questões nem provas, é aceito e importado com listas vazias', () => {
    const antigo = JSON.parse(JSON.stringify(novo()));
    delete antigo.user.questoes;
    delete antigo.user.provas;
    expect(validarAppData(antigo, seed)).toEqual([]);
    expect(fazer(novo(), { t: 'importar', dados: antigo }).user).toMatchObject({ questoes: [], provas: [] });
  });
});
