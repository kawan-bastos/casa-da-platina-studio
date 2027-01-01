import { useState } from 'react';
import { camposDisponiveis, exportarInformacoes } from '../editorial/exportar-informacoes.ts';
import { secoesInformacoes } from '../editorial/intercambio-informacoes.ts';
import { Dialogo } from './dialogo.tsx';
import { ExportarJson } from './exportar-json.tsx';
import { usarMidias } from './imagem.tsx';

export default function ExportarInformacoes({ fechar }: { fechar: () => void }) {
  const { projeto, secao } = usarMidias();
  const campos = camposDisponiveis(projeto);
  const grupoInicial = secao === 'preparacao' ? ['Preparação', 'Recomendações', 'Plano de ação']
    : secao === 'midias' ? ['Imagens', 'Galeria'] : secao === 'fontes' ? ['Fontes e créditos'] : secoesInformacoes;
  const [selecao, escolher] = useState(() => new Set(campos.filter(c => grupoInicial.includes(c.secao)).map(c => c.caminho)));
  function marcar(caminhos: string[], incluir: boolean) {
    const nova = new Set(selecao);
    for (const caminho of caminhos) {
      if (incluir) nova.add(caminho);
      else nova.delete(caminho);
    }
    escolher(nova);
  }
  return <Dialogo titulo="Exportar informações" fechar={fechar}>
    <div className="lote-roteiro">
      <small>O JSON inclui a identidade do jogo e as referências de edições e expansões. Revise os textos antes de compartilhar.</small>
      <div className="acoes-lista">
        <button className="botao" onClick={() => marcar(campos.map(c => c.caminho), true)}>Selecionar tudo</button>
        {['catalogo.', 'ficha.'].map(destino => campos.some(c => c.caminho.startsWith(destino)) &&
          <button className="botao" key={destino} onClick={() => escolher(new Set(campos.filter(c => c.caminho.startsWith(destino)).map(c => c.caminho)))}>
            {destino === 'catalogo.' ? 'Só catálogo' : 'Só ficha'}
          </button>)}
        <button className="botao" onClick={() => escolher(new Set())}>Limpar seleção</button>
      </div>
      {secoesInformacoes.map(secao => {
        const grupo = campos.filter(c => c.secao === secao);
        if (!grupo.length) return null;
        const todos = grupo.every(c => selecao.has(c.caminho));
        return <details key={secao}>
          <summary>{secao} · {grupo.filter(c => selecao.has(c.caminho)).length} de {grupo.length}</summary>
          <div className="campos-lote">
            {grupo.map(c => <label className="check" key={c.caminho}>
              <input type="checkbox" checked={selecao.has(c.caminho)} onChange={e => marcar([c.caminho], e.currentTarget.checked)} />
              {c.rotulo}
            </label>)}
          </div>
          {grupo.length > 1 && <button className="botao" onClick={() => marcar(grupo.map(c => c.caminho), !todos)}>
            {todos ? 'Limpar grupo' : 'Selecionar grupo'}
          </button>}
        </details>;
      })}
      <ExportarJson tipo="informacoes" gerar={() => exportarInformacoes(projeto, selecao)} fechar={fechar} />
    </div>
  </Dialogo>;
}
