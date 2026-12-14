import { useState } from 'react';
import type { TipoProva } from '../domain/types';
import { useApp, seed } from '../store/AppStore';
import { DISCURSIVAS } from '../domain/concursos';
import { erroProva } from '../domain/desempenho';
import { diffDias, fmtDia, fmtPct, isoDia } from '../domain/util';
import { Cabecalho, Icone, Painel, Vazio } from '../ui/primitives';
import { useUi } from '../ui/UiContext';

const num = (x: number) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

// Simulados e treinos da prova discursiva do cargo, com a nota e a data.
export function Provas() {
  const { dados, despachar } = useApp();
  const { confirmar } = useUi();
  const disc = DISCURSIVAS[seed.cargo?.id ?? ''];
  const hoje = isoDia();
  const [tipo, setTipo] = useState<TipoProva>('simulado');
  const [data, setData] = useState(hoje);
  const [nota, setNota] = useState('');
  const [maximo, setMaximo] = useState('70');
  const [notas, setNotas] = useState('');
  const [erro, setErro] = useState('');
  const lista = [...dados.user.provas].sort((a, b) => b.data.localeCompare(a.data));
  const nomeDe = (t: TipoProva) => (t === 'simulado' ? 'Simulado' : disc?.nome ?? 'Discursiva');

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const p = { data, tipo, nota: Number(nota.replace(',', '.')), maximo: tipo === 'simulado' ? Number(maximo) : disc!.maximo, notas };
    const problema = nota.trim() ? erroProva(p) : 'Informe a nota.';
    if (problema) return setErro(problema);
    if (despachar({ t: 'provaSalvar', ...p }, `${nomeDe(tipo)} registrado.`)) {
      setNota('');
      setNotas('');
      setErro('');
    }
  };

  const resumo = (t: TipoProva) => {
    const l = lista.filter((p) => p.tipo === t);
    const ultimo = l[0];
    return (
      <div className="kpi">
        <div className="kpi-k">{nomeDe(t)}</div>
        <div className="kpi-v">{ultimo ? (t === 'simulado' ? fmtPct(ultimo.nota / ultimo.maximo) : num(ultimo.nota)) : '—'}</div>
        <div className="kpi-s">
          {!ultimo ? 'nenhum registro' : <>último há {diffDias(ultimo.data, hoje)} dia(s) · melhor {t === 'simulado' ? fmtPct(Math.max(...l.map((p) => p.nota / p.maximo))) : num(Math.max(...l.map((p) => p.nota)))} · {l.length} no total</>}
        </div>
        {t !== 'simulado' && disc && <div className="kpi-s">mínimo para habilitar: {disc.minimo} de {disc.maximo}</div>}
      </div>
    );
  };

  return (
    <div className="pagina">
      <Cabecalho
        titulo="Simulados e provas"
        subtitulo={disc ? `Registre os simulados e os treinos de ${disc.nome}, que é eliminatória (${disc.ref}).` : 'Registre os simulados. Este edital não tem prova discursiva para o seu cargo.'}
      />

      <section className="kpis" aria-label="Resumo">
        {resumo('simulado')}
        {disc && resumo(disc.tipo)}
      </section>

      <Painel titulo="Novo registro">
        <form className="form" onSubmit={salvar}>
          <div className="form-grade">
            <div className="campo">
              <label htmlFor="pv-tipo">Tipo</label>
              <select id="pv-tipo" value={tipo} onChange={(e) => { setTipo(e.target.value as TipoProva); setErro(''); }}>
                <option value="simulado">Simulado</option>
                {disc && <option value={disc.tipo}>{disc.nome}</option>}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="pv-data">Data</label>
              <input id="pv-data" type="date" required max={hoje} value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="pv-nota">{tipo === 'simulado' ? 'Acertos' : `Nota (0 a ${disc?.maximo})`}</label>
              <input id="pv-nota" inputMode="decimal" value={nota} onChange={(e) => setNota(e.target.value)} />
            </div>
            {tipo === 'simulado' && (
              <div className="campo">
                <label htmlFor="pv-max">Total de questões</label>
                <input id="pv-max" type="number" min={1} max={1000} value={maximo} onChange={(e) => setMaximo(e.target.value)} />
              </div>
            )}
          </div>
          <div className="campo">
            <label htmlFor="pv-notas">Observações <span className="nota">(opcional)</span></label>
            <textarea id="pv-notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Tema, onde perdeu pontos, o que revisar…" />
          </div>
          {erro && <p className="campo-ajuda rev-atraso" role="alert">{erro}</p>}
          <div className="acoes"><button type="submit" className="btn primario">Registrar</button></div>
        </form>
      </Painel>

      <Painel titulo="Registros">
        {lista.length === 0 ? (
          <Vazio icone="alvo">Nenhum simulado ou treino registrado.</Vazio>
        ) : (
          <ul className="lista">
            {lista.map((p) => (
              <li key={p.id}>
                <span className="num" style={{ width: 48 }}>{fmtDia(p.data)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b>{nomeDe(p.tipo)}</b> · {num(p.nota)} de {num(p.maximo)} ({fmtPct(p.nota / p.maximo)})
                  {p.tipo !== 'simulado' && disc && p.nota < disc.minimo && <span className="chip chip-erro" style={{ marginLeft: 8 }}>abaixo do mínimo</span>}
                  {p.notas && <span className="nota" style={{ display: 'block' }}>{p.notas}</span>}
                </span>
                <button className="btn-icone pq" aria-label={`Excluir registro de ${fmtDia(p.data)}`} title="Excluir" onClick={async () => { if (await confirmar('Excluir registro?', `${nomeDe(p.tipo)} de ${fmtDia(p.data)}.`, 'Excluir')) despachar({ t: 'provaExcluir', id: p.id }, 'Registro excluído.'); }}><Icone nome="lixeira" tam={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </Painel>
    </div>
  );
}
