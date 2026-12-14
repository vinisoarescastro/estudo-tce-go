import { abrirBanco } from './db';
import { prepararEditais } from './cargos';
import { carregarDados } from './repositorio';
import { ServicoDados } from './servico';
import * as auth from './auth';
import { EQUIVALENCIAS } from './equivalencias';
import { configurarLog } from './log';
import type { Acao } from '../src/domain/actions';
import { isoDia } from '../src/domain/util';

configurarLog('erro', true);

describe('planejamento, triagem, questões e provas no banco', () => {
  test('tudo o que é gravado volta igual, e o "já sei" vale no conteúdo equivalente do outro edital', async () => {
    const db = abrirBanco(':memory:');
    const seeds = prepararEditais(db).porCargo;
    await auth.criarUsuario(db, { email: 'a@exemplo.com', nome: 'A', senha: 'cofre-de-aco-1234', cargoId: 'B02', papel: 'admin' });
    db.prepare("INSERT INTO inscricoes (usuario_id, cargo_id, ativa, criada_em) VALUES (1, 'IFG308', 1, ?)").run(new Date().toISOString());
    const servico = new ServicoDados(db, seeds);
    const par = EQUIVALENCIAS.find((p) => [p.a, p.b].some((x) => x.startsWith('t')) && [p.a, p.b].some((x) => x.startsWith('i')))!;
    const noB02 = par.a.startsWith('t') ? par.a : par.b;
    const noIfg = noB02 === par.a ? par.b : par.a;
    servico.obter(1, 'IFG308');

    const hoje = isoDia();
    const fazer = (a: Acao) => servico.aplicar(1, 'B02', { acao: a, versaoBase: servico.versao(1) });
    fazer({ t: 'config', valor: { focoEssencial: true, retaFinalDias: 7, limiteRevisoes: 5, folgasSemana: [0], folgas: ['2026-12-25'] } });
    fazer({ t: 'triagem', topicoIds: [noB02], valor: 'sei' });
    fazer({ t: 'questoesRegistrar', topicoId: noB02, data: hoje, feitas: 10, certas: 7 });
    fazer({ t: 'provaSalvar', data: hoje, tipo: 'simulado', nota: 40, maximo: 70, notas: 'primeiro' });
    fazer({ t: 'provaSalvar', data: hoje, tipo: 'estudo_caso', nota: 55.5, maximo: 100, notas: '' });

    const memoria = servico.obter(1, 'B02').dados.user;
    const banco = carregarDados(db, 1, 'B02')!.user;
    expect(banco.config).toEqual(memoria.config);
    expect(banco.topicos[noB02]).toEqual(memoria.topicos[noB02]);
    expect(banco.questoes).toEqual(memoria.questoes);
    expect(banco.provas).toEqual(memoria.provas);
    expect(carregarDados(db, 1, 'IFG308')!.user.topicos[noIfg]).toMatchObject({ status: 'estudado', triagem: 'sei' });

    fazer({ t: 'questoesExcluir', id: memoria.questoes[0].id });
    fazer({ t: 'provaExcluir', id: memoria.provas[0].id });
    expect(carregarDados(db, 1, 'B02')!.user).toMatchObject({ questoes: [], provas: [{ tipo: 'estudo_caso' }] });

    fazer({ t: 'reiniciar' });
    expect(carregarDados(db, 1, 'B02')!.user).toMatchObject({ questoes: [], provas: [] });
    db.close();
  });
});
