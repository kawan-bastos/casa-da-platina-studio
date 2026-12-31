import { useMemo, useState } from 'react';
import { texto } from '../editorial/editores.ts';
import { exportarMarcadores, inventarioMarcadores } from '../editorial/exportar-marcadores.ts';
import type { BaseRaster } from '../editorial/intercambio-marcadores.ts';
import type { IndiceMarcadores } from '../editorial/lote-marcadores.ts';
import { idMapa, tituloMapa } from '../editorial/mapas.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { Dialogo } from './dialogo.tsx';
import { ExportarJson } from './exportar-json.tsx';
import { Pagina } from './intercambio.tsx';

export function ExportarMarcadores({ ctx, bases, fechar }: {
  ctx: IndiceMarcadores; bases: Map<string, BaseRaster>; fechar: () => void;
}) {
  const [regiao, limitar] = useState('');
  const [camada, filtrarCamada] = useState('');
  const [estado, filtrar] = useState('');
  const [busca, buscar] = useState('');
  const [ignorados, ignorar] = useState(new Set<number>());
  const { linhas, erro } = useMemo(() => {
    try { return { linhas: inventarioMarcadores(ctx, bases), erro: '' }; }
    catch (falha) { return { linhas: [], erro: mensagemDeErro(falha) }; }
  }, [ctx, bases]);
  const termo = normalizar(busca.trim());
  const visiveis = linhas.map((linha, i) => ({ linha, i })).filter(({ linha: { registro: r, pendente } }) =>
    (!regiao || r.regiao === regiao) && (!camada || r.ponto.camada === camada)
    && (!estado || (estado === 'pendentes') === pendente)
    && (!termo || normalizar(tituloMapa(r.ponto) + ' ' + idMapa(r.ponto)).includes(termo)));
  const selecionados = visiveis.filter(({ i }) => !ignorados.has(i));
  function selecionar(indices: number[], ativo: boolean) {
    const novos = new Set(ignorados);
    for (const i of indices) {
      if (ativo) novos.delete(i);
      else novos.add(i);
    }
    ignorar(novos);
  }
  return <Dialogo titulo="Exportar marcadores" fechar={fechar}>
    <div className="lote-roteiro lote-marcadores">
      <p>Intercâmbio editorial · Inclui pesquisa privada e pode conter spoilers. As imagens locais usam referências do projeto.</p>
      {erro && <p role="alert" className="texto-erro">{erro}</p>}
      <div className="campos-lote">
        <select aria-label="Região" value={regiao} onChange={e => limitar(e.currentTarget.value)}>
          <option value="">Todas as regiões</option>
          {[...new Set(linhas.map(l => l.registro.regiao))].map(id => <option key={id} value={id}>{id}</option>)}
        </select>
        <select aria-label="Camada" value={camada} onChange={e => filtrarCamada(e.currentTarget.value)}>
          <option value="">Todas as camadas</option>
          {[...new Set(linhas.map(l => texto(l.registro.ponto.camada)))].map(id => <option key={id} value={id}>{id}</option>)}
        </select>
        <select aria-label="Estado" value={estado} onChange={e => filtrar(e.currentTarget.value)}>
          <option value="">Todos os estados</option><option value="pendentes">Pendentes</option><option value="confirmados">Confirmados</option>
        </select>
        <input type="search" aria-label="Buscar marcadores" placeholder="Buscar marcadores" value={busca} onChange={e => buscar(e.currentTarget.value)} />
      </div>
      <div className="linha-acao">
        <small>{selecionados.length} de {visiveis.length} no filtro</small>
        <button className="botao" onClick={() => selecionar(visiveis.map(v => v.i), true)}>Marcar todos</button>
        <button className="botao" onClick={() => selecionar(visiveis.map(v => v.i), false)}>Desmarcar todos</button>
      </div>
      <div className="propostas-lote">
        <Pagina key={termo + estado + regiao + camada} lista={visiveis} render={({ linha: { registro: r, pendente }, i }) =>
          <label className="check" key={i}>
            <input type="checkbox" checked={!ignorados.has(i)} onChange={e => selecionar([i], e.currentTarget.checked)} />
            {tituloMapa(r.ponto)} · {idMapa(r.ponto)} · {r.regiao} / {texto(r.ponto.camada)} · {pendente ? 'Pendente' : r.estado}
          </label>} />
      </div>
      <ExportarJson tipo="marcadores" fechar={fechar} gerar={() => exportarMarcadores(ctx, selecionados.map(v => v.linha))} />
    </div>
  </Dialogo>;
}
