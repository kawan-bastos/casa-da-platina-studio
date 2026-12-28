import { usarConfirmacao } from './dialogo.tsx';
import { caminhoDoPonto } from '../editorial/mapas.ts';
import { usarMidias } from './imagem.tsx';
import { useState } from 'react';
import { aplica, fichaDe, ids, itens, nome, texto } from '../editorial/editores.ts';
import type { ObjetoJson } from '../editorial/json.ts';
import { normalizar, vincularConquista, type referencias } from '../editorial/roteiro.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';

export function Referencias({ projeto, capitulo, passo, mudar, executar, abrir, refs, abrirChecklist }: {
  refs: ReturnType<typeof referencias>;
  projeto: ProjetoDeGuia;
  capitulo: ObjetoJson;
  passo?: ObjetoJson;
  mudar: (valores: string[] | undefined) => void;
  executar: (acao: () => ProjetoDeGuia) => void;
  abrir: (id: string) => void;
  abrirChecklist: (lista: ObjetoJson, item?: ObjetoJson) => void;
}) {
  const ficha = fichaDe(projeto.rascunho);
  const { ir } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const { conquistas, legadas, marcadores, pontosVinculados } = refs;
  const [busca, pesquisar] = useState('');
  const [filtro, filtrar] = useState('');
  const [edicao, escolher] = useState('');
  const listas = itens(ficha.listas);
  const edicoes = itens(ficha.edicoes);
  const atuais = ids(passo ? passo.itens : capitulo.listas);
  const opcoes = listas.flatMap(lista => (passo ? itens(lista.itens) : [lista]).map(item => ({
    id: texto(item.id), titulo: passo ? texto(item.texto) : nome(lista), lista, item,
  })));
  const invalidos = [...new Set(atuais.filter((id, i) => atuais.indexOf(id) !== i || !opcoes.some(o => o.id === id)))];
  const vinculados = atuais.map(id => opcoes.find(o => o.id === id)?.titulo ?? id);
  const visiveis = opcoes.filter(({ titulo, lista, id }) =>
    (!edicao || aplica(lista, { id: edicao })) && normalizar([titulo, nome(lista), id].join(' ')).includes(normalizar(busca)));
  const metas = itens(ficha.conquistas).filter(m => (!passo || m.capitulo === capitulo.id)
    && normalizar(nome(m)).includes(normalizar(filtro)));
  function marcar(id: string) {
    const nova = atuais.includes(id) ? atuais.filter(v => v !== id) : [...atuais, id];
    mudar(nova.length ? nova : undefined);
  }

  return <>
    <details data-campo={passo ? 'itens' : 'listas'}>
      <summary>{passo ? 'Itens e colecionáveis' : 'Checklists'} ({atuais.length}) {invalidos.length > 0 && '· Revisar'}</summary>
      <div className="bloco-campos">
        {vinculados.length > 0 && <p className="dica">Vínculos atuais · {vinculados.join(' · ')}</p>}
        {!listas.length && <p className="dica">Este guia ainda não tem checklists.</p>}
        {listas.length > 0 && <div className="linha-campos">
          <input type="search" placeholder="Pesquisar listas e itens" aria-label="Pesquisar listas e itens" value={busca} onChange={e => pesquisar(e.currentTarget.value)} />
          <select aria-label="Filtrar por edição" value={edicao} onChange={e => escolher(e.currentTarget.value)}>
            <option value="">Todas as edições</option>
            {edicoes.map(e => <option key={texto(e.id)} value={texto(e.id)}>{nome(e)}</option>)}
          </select>
        </div>}
        {invalidos.map(id => <div key={id} className="linha-acao">
          <small className="texto-erro">Referência inexistente ou repetida · {id}</small>
          <button className="botao" onClick={() => marcar(id)}>Desvincular</button>
        </div>)}
        <div className="vinculos">
          {visiveis.map(({ id, titulo, lista, item }) => <div key={id} className="linha-acao"><label className="check">
            <input type="checkbox" checked={atuais.includes(id)} onChange={() => marcar(id)} />
            <span>{titulo}<small>{passo && nome(lista) + ' · '}{lista.colecionaveis && 'Colecionáveis · '}
              {lista.edicoes === undefined ? 'Todas as edições' : edicoes.filter(e => aplica(lista, e)).map(nome).join(', ') || 'Edição indisponível'}</small></span>
          </label>
            {atuais.includes(id) && <button className="botao" onClick={() => abrirChecklist(lista, passo ? item : undefined)}>Abrir</button>}
          </div>)}
          {listas.length > 0 && !visiveis.length && <small>Nenhum resultado.</small>}
        </div>
      </div>
    </details>
    <details>
      <summary>Conquistas ({conquistas.length})</summary>
      <div className="bloco-campos">
        {passo && !passo.id && <p className="dica">Atribua um ID para vincular esta etapa. Confira os vínculos por título antes de alterar o texto.</p>}
        {legadas.length > 0 && <p className="dica">Possíveis vínculos por título ou capítulo · {legadas.map(nome).join(', ')}</p>}
        {conquistas.length > 0 && <p className="dica">Vinculadas · {conquistas.map(nome).join(' · ')}</p>}
        {passo && <p className="dica">A primeira etapa vinculada abre “Ver no roteiro”. A última recebe o cartão da conquista. Novos vínculos entram no fim.</p>}
        <input type="search" placeholder="Pesquisar conquistas" aria-label="Pesquisar conquistas" value={filtro} onChange={e => filtrar(e.currentTarget.value)} />
        <div className="vinculos">
          {!metas.length && <small>{passo ? 'Nenhuma conquista disponível neste capítulo.' : 'Nenhuma conquista encontrada.'}</small>}
          {metas.map(meta => {
            const vinculada = conquistas.includes(meta);
            const passos = ids(meta.passos);
            const outro = !passo && meta.capitulo && !vinculada;
            const bloqueada = !!outro || (!passo && !!passos.length) || (!!passo && !passo.id);
            const destino = itens(ficha.capitulos).find(c => c.id === meta.capitulo);
            return <div key={texto(meta.id)} className="linha-acao">
              <label className="check">
                <input type="checkbox" checked={vinculada} disabled={bloqueada} onChange={async () => {
                  if (passo && vinculada && passos[0] === passo.id &&
                    !await pedirConfirmacao('Remover a primeira etapa altera o destino de “Ver no roteiro”. Continuar?')) return;
                  executar(() => vincularConquista(projeto, meta, capitulo, passo));
                }} />
                <span>{nome(meta)}
                  {outro && <small>Vinculada a {destino ? nome(destino) : texto(meta.capitulo)}</small>}
                  {!passo && vinculada && passos.length > 0 && <small>Desvincule as etapas antes de trocar o capítulo.</small>}
                  {passo && vinculada && <small>Posição {passos.indexOf(texto(passo.id)) + 1} de {passos.length}</small>}
                </span>
              </label>
              <button className="botao" onClick={() => abrir(texto(meta.id))}>Editar</button>
            </div>;
          })}
        </div>
      </div>
    </details>
    {marcadores.length > 0 && <details>
      <summary>Mapa ({marcadores.length})</summary>
      <ul className="referencias">{marcadores.map((v, i) => <li key={i}><button className="botao" onClick={() => ir(caminhoDoPonto(projeto, pontosVinculados[i]))}>{v}</button></li>)}</ul>
    </details>}
  </>;
}
