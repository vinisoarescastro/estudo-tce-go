import { useState } from 'react';
import type { Topico, Triagem as Opcao } from '../domain/types';
import { useApp, seed } from '../store/AppStore';
import { estadoDe, isConcluido } from '../domain/progress';
import { prioridadeTopico } from '../domain/cycle';
import { ehEssencial } from '../domain/essencial';
import { Cabecalho, Icone, Painel, PrioridadeTag, Vazio } from '../ui/primitives';
import { useUi } from '../ui/UiContext';

const OPCOES: { valor: Opcao; rotulo: string }[] = [
  { valor: 'sei', rotulo: 'Já sei' },
  { valor: 'ver', rotulo: 'Preciso ver' },
  { valor: 'nunca', rotulo: 'Nunca vi' },
];

// Triagem inicial: classificar rapidamente o que ainda não foi concluído.
export function Triagem() {
  const { dados, despachar } = useApp();
  const { abrirTopico, confirmar } = useUi();
  const u = dados.user;
  const [soEssencial, setSoEssencial] = useState(true);
  const [soSemMarca, setSoSemMarca] = useState(false);
  const [aberta, setAberta] = useState('');

  // Entram os não concluídos e o que foi marcado como "já sei" (para poder desfazer).
  const elegivel = (t: Topico) => {
    const e = estadoDe(u, t.id);
    return !isConcluido(e.status) || e.triagem === 'sei';
  };
  const base = seed.topicos.filter((t) => elegivel(t) && (!soEssencial || ehEssencial(t, u)));
  const conta = (v: Opcao | undefined) => base.filter((t) => estadoDe(u, t.id).triagem === v).length;

  const marcar = (ids: string[], valor: Opcao | null, msg?: string) => despachar({ t: 'triagem', topicoIds: ids, valor }, msg);
  const marcarResto = async (disc: string, ids: string[], o: (typeof OPCOES)[number]) => {
    if (await confirmar(`Marcar ${ids.length} como “${o.rotulo}”?`, `Todos os conteúdos sem marcação de ${disc} serão marcados.`, 'Marcar')) marcar(ids, o.valor, `${ids.length} conteúdos marcados.`);
  };

  return (
    <div className="pagina">
      <Cabecalho
        titulo="Triagem"
        subtitulo="Separe o que você já sabe do que precisa estudar. Vá rápido: dá para mudar depois."
        info={
          <>
            <p><b>Já sei</b>: conta como concluído, sai da meta e não entra nas revisões. Não conta como ritmo de estudo.</p>
            <p><b>Preciso ver</b>: vem antes de “nunca vi” entre os conteúdos de mesma prioridade.</p>
            <p><b>Nunca vi</b>: segue pendente, na ordem normal.</p>
          </>
        }
      />

      <div className="barra-ferramentas">
        <label className="check"><input type="checkbox" checked={soEssencial} onChange={(e) => setSoEssencial(e.target.checked)} /> Só Urgentes e Altos</label>
        <label className="check"><input type="checkbox" checked={soSemMarca} onChange={(e) => setSoSemMarca(e.target.checked)} /> Só sem marcação</label>
      </div>
      <p className="nota" aria-live="polite">
        {conta(undefined)} sem marcação · {conta('sei')} já sei · {conta('ver')} preciso ver · {conta('nunca')} nunca vi
      </p>

      {base.length === 0 && <Painel><Vazio icone="check" titulo="Nada para triar">Não há conteúdos pendentes neste recorte.</Vazio></Painel>}

      <div className="pilha">
        {seed.disciplinas.map((d) => {
          const doDisc = base.filter((t) => t.disciplinaId === d.id);
          if (!doDisc.length) return null;
          const semMarca = doDisc.filter((t) => !estadoDe(u, t.id).triagem);
          const lista = soSemMarca ? semMarca : doDisc;
          const abre = aberta === d.id;
          return (
            <div key={d.id} className="disc">
              <button className="disc-cab triagem-cab" aria-expanded={abre} onClick={() => setAberta(abre ? '' : d.id)}>
                <Icone nome="direita" tam={16} />
                <span className="disc-nome">{d.nome}</span>
                <span className="nota">{semMarca.length ? `${semMarca.length} sem marcação` : 'tudo marcado'}</span>
              </button>
              {abre && (
                <>
                  {semMarca.length > 0 && (
                    <div className="triagem-lote">
                      <span className="nota">Os {semMarca.length} sem marcação:</span>
                      {OPCOES.map((o) => <button key={o.valor} className="btn pq" onClick={() => void marcarResto(d.nomeCurto, semMarca.map((t) => t.id), o)}>{o.rotulo}</button>)}
                    </div>
                  )}
                  <ul className="triagem-lista">
                    {lista.map((t) => {
                      const atual = estadoDe(u, t.id).triagem;
                      return (
                        <li key={t.id}>
                          <button className="link link-sutil triagem-titulo" onClick={() => abrirTopico(t.id)}><span className="num-item">nº {t.numero}</span>{t.titulo}</button>
                          <PrioridadeTag p={prioridadeTopico(t, u)} propria={!!estadoDe(u, t.id).prioridade} />
                          <span className="triagem-op" role="group" aria-label={`Triagem de nº ${t.numero}`}>
                            {OPCOES.map((o) => (
                              <button key={o.valor} className={`btn pq ${atual === o.valor ? 'primario' : ''}`} aria-pressed={atual === o.valor} onClick={() => marcar([t.id], atual === o.valor ? null : o.valor)}>{o.rotulo}</button>
                            ))}
                          </span>
                        </li>
                      );
                    })}
                    {!lista.length && <li><span className="nota">Nenhum conteúdo sem marcação.</span></li>}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
