import { useState } from 'react';
import type { Topico } from '../domain/types';
import { useApp } from '../store/AppStore';
import { acertosPor, erroQuestoes } from '../domain/desempenho';
import { fmtDia, fmtPct, isoDia } from '../domain/util';
import { Icone } from './primitives';

export interface ValorQuestoes { feitas: string; certas: string }
export const SEM_QUESTOES: ValorQuestoes = { feitas: '', certas: '' };

/** Converte os campos opcionais: null se não preenchidos; mensagem de erro se incompletos ou inválidos. */
export function lerQuestoes(v: ValorQuestoes, data: string): { feitas: number; certas: number } | null | string {
  if (!v.feitas && !v.certas) return null;
  if (!v.feitas || !v.certas) return 'Preencha as questões feitas e os acertos, ou deixe os dois em branco.';
  const q = { feitas: Number(v.feitas), certas: Number(v.certas) };
  return erroQuestoes({ ...q, data, topicoId: '-' }) ?? q;
}

export function CamposQuestoes({ valor, onChange, prefixo, erro }: { valor: ValorQuestoes; onChange: (v: ValorQuestoes) => void; prefixo: string; erro?: string }) {
  return (
    <div>
      <div className="form-grade">
        <div className="campo">
          <label htmlFor={`${prefixo}-qf`}>Questões feitas <span className="nota">(opcional)</span></label>
          <input id={`${prefixo}-qf`} type="number" min={1} max={1000} value={valor.feitas} onChange={(e) => onChange({ ...valor, feitas: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor={`${prefixo}-qc`}>Acertos</label>
          <input id={`${prefixo}-qc`} type="number" min={0} max={1000} value={valor.certas} onChange={(e) => onChange({ ...valor, certas: e.target.value })} />
        </div>
      </div>
      {erro && <p className="campo-ajuda rev-atraso" role="alert">{erro}</p>}
    </div>
  );
}

// Seção da ficha do conteúdo: total de acertos, novo registro e registros anteriores.
export function SecaoQuestoes({ topico }: { topico: Topico }) {
  const { dados, despachar } = useApp();
  const [valor, setValor] = useState(SEM_QUESTOES);
  const [erro, setErro] = useState('');
  const registros = dados.user.questoes.filter((q) => q.topicoId === topico.id).sort((a, b) => b.data.localeCompare(a.data));
  const total = acertosPor(registros, (q) => q.topicoId).get(topico.id);

  const registrar = () => {
    const q = lerQuestoes(valor, isoDia());
    if (q === null) return setErro('Informe as questões feitas e os acertos.');
    if (typeof q === 'string') return setErro(q);
    if (despachar({ t: 'questoesRegistrar', topicoId: topico.id, data: isoDia(), ...q }, 'Questões registradas.')) {
      setValor(SEM_QUESTOES);
      setErro('');
    }
  };

  return (
    <section className="ficha-secao">
      <h3>Questões {total && <span className="contador">{fmtPct(total.pct)} de acerto em {total.feitas}</span>}</h3>
      <CamposQuestoes valor={valor} onChange={setValor} prefixo="det" erro={erro} />
      <div className="form-linha"><button type="button" className="btn" onClick={registrar}>Registrar questões</button></div>
      {registros.length > 0 && (
        <ul className="lista">
          {registros.map((q) => (
            <li key={q.id}>
              <span className="num" style={{ width: 48 }}>{fmtDia(q.data)}</span>
              <span style={{ flex: 1 }}>{q.certas} de {q.feitas} ({fmtPct(q.certas / q.feitas)})</span>
              <button className="btn-icone pq" aria-label={`Excluir registro de ${fmtDia(q.data)}`} title="Excluir" onClick={() => despachar({ t: 'questoesExcluir', id: q.id }, 'Registro excluído.')}><Icone nome="x" tam={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
