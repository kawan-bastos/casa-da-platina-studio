import { caminhoDoPonto } from '../editorial/mapas.ts';
import { usarMidias } from './imagem.tsx';
import { lazy, memo, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ehTexto } from '../validacao-do-guia-online.ts';
import {
  adicionarItens, alterarItem, alterarLista, criarLista, indexarChecklist, indexarReferencias, marcarColecionaveis, preverItens,
  removerChecklist, reordenarChecklist, transferirItem, vincularLista,
  type IndiceChecklist, type Referencia,
} from '../editorial/checklist.ts';
import { aplica, edicoesAusentes, fichaDe, ids, itens, nome, registros, texto } from '../editorial/editores.ts';
import type { ObjetoJson } from '../editorial/json.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { chave, normalizar } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { Dialogo, usarConfirmacao } from './dialogo.tsx';
import { BotoesDeOrdem, Ordenacao } from './ordenacao.tsx';
import { Opcoes } from './propriedades.tsx';

const ImportarChecklist = lazy(() => import('./importar-checklist.tsx'));
const ExportarChecklist = lazy(() => import('./exportar-checklist.tsx'));

export type SelecaoChecklist = { lista: number; item?: number };
type Acao = 'lista' | 'item' | 'lote' | 'duplicar' | 'remover' | 'mover';
type Filtros = { busca?: string; edicao?: string; colecao?: boolean; estado?: string };
type Executar = (acao: () => ProjetoDeGuia) => void;

function cobertura(lista: ObjetoJson, edicoes: ObjetoJson[]) {
  if (lista.edicoes === undefined) return 'Todas as edições';
  return edicoes.filter(e => aplica(lista, e)).map(nome).join(', ') || 'Sem edição';
}

function corresponde(busca: string, registro: ObjetoJson, item: boolean) {
  return normalizar([item ? registro.texto : registro.titulo, registro.id].join(' ')).includes(busca);
}

const Resumo = memo(function Resumo({ registro, central, problema, total, edicoes }: {
  registro: ObjetoJson;
  central: boolean;
  problema?: string;
  total: number;
  edicoes?: ObjetoJson[];
}) {
  const detalhes = central ? [] : [itens(registro.itens).length + ' itens',
    registro.colecionaveis ? 'Colecionáveis' : 'Objetivos', cobertura(registro, edicoes ?? [])];
  if (total) detalhes.push(total + ' vínculos');
  return <>
    <strong>{central ? texto(registro.texto) || 'Sem texto' : texto(registro.titulo) || 'Sem título'}</strong>
    {!!detalhes.length && <small>{detalhes.join(' · ')}</small>}
    {problema && <small className="texto-erro">{problema}</small>}
  </>;
});

function Navegacao({ indice, lista, item, filtros, filtrar, selecionar, criar, mover, central, marcados, marcar }: {
  marcados: Set<number>;
  marcar: (registros: ObjetoJson[], ativo: boolean) => void;
  indice: IndiceChecklist;
  lista?: ObjetoJson;
  item?: ObjetoJson;
  filtros: Filtros;
  filtrar: (f: Filtros) => void;
  selecionar: (r: ObjetoJson) => void;
  criar: (a: Acao) => void;
  mover: (de: number, para: number) => void;
  central: boolean;
}) {
  const { edicoes, referencias, problemaItem, problemaLista } = indice;
  const registros = useMemo(() => central ? itens(lista?.itens) : indice.listas, [central, lista, indice.listas]);
  const atual = central ? item : lista;
  const busca = useDeferredValue(normalizar(filtros.busca?.trim() ?? ''));
  const filtrando = Object.values(filtros).some(Boolean);
  const linhas = useMemo(() => registros.flatMap((r, posicao) => {
    if (filtros.edicao && !aplica(r, { id: filtros.edicao }) || filtros.colecao && !r.colecionaveis) return [];
    if (busca && !corresponde(busca, r, central)) return [];
    const problema = central ? problemaItem(r) : problemaLista(r);
    const refs = central && lista ? referencias(lista, r) : referencias(r);
    if (filtros.estado === 'pendencias' && !problema || filtros.estado === 'referencias' && !refs.length) return [];
    return [{ r, posicao, problema, total: refs.length }];
  }), [registros, filtros, busca, central, lista, problemaItem, problemaLista, referencias]);
  const ordem = { total: registros.length, mover };
  const rotulo = central ? 'Itens' : 'Listas';
  const visivel = linhas.some(l => l.r === atual);

  const selecionado = atual && chave(atual);
  useEffect(() => {
    if (selecionado && visivel) {
      const linha = document.querySelector<HTMLElement>('[data-checklist="' + selecionado + '"]');
      const painel = linha?.closest<HTMLElement>('.registros');
      if (linha && painel) {
        const topo = linha.getBoundingClientRect().top - painel.getBoundingClientRect().top;
        if (topo < 0 || topo + linha.offsetHeight > painel.clientHeight) painel.scrollTop += topo;
      }
    }
  }, [selecionado, visivel]);

  return <section className="lista-editor">
    <div className="cabecalho-lista">
      <h3>{rotulo} <small>{linhas.length} de {registros.length}</small></h3>
      <button className="botao principal" onClick={() => criar(central ? 'item' : 'lista')}>{central ? 'Novo item' : 'Nova lista'}</button>
    </div>
    {central && <button className="botao" onClick={() => criar('lote')}>Adicionar vários itens</button>}
    <input type="search" placeholder={central ? 'Texto ou ID do item' : 'Título ou ID da lista'}
      aria-label={'Pesquisar ' + rotulo.toLowerCase()} value={filtros.busca ?? ''}
      onChange={e => filtrar({ ...filtros, busca: e.currentTarget.value })} />
    {!central && <>
      <select aria-label="Filtrar listas por edição" value={filtros.edicao ?? ''}
        onChange={e => filtrar({ ...filtros, edicao: e.currentTarget.value })}>
        <option value="">Todas as edições</option><Opcoes registros={edicoes} />
      </select>
      <label className="check"><input type="checkbox" checked={!!filtros.colecao}
        onChange={e => filtrar({ ...filtros, colecao: e.currentTarget.checked })} />Só colecionáveis</label>
    </>}
    <select aria-label={'Filtrar ' + rotulo.toLowerCase()} value={filtros.estado ?? ''}
      onChange={e => filtrar({ ...filtros, estado: e.currentTarget.value })}>
      <option value="">Todos os registros</option>
      <option value="referencias">Com referências</option>
      <option value="pendencias">Com pendências</option>
    </select>
    {linhas.length > 0 && <label className="check">
      <input type="checkbox" checked={linhas.every(({ r }) => marcados.has(chave(r)))}
        onChange={e => marcar(linhas.map(l => l.r), e.currentTarget.checked)} />
      Selecionar {central ? 'itens' : 'listas'} visíveis
    </label>}
    {filtrando ? <div className="linha-acao">
      <small>{atual && !visivel ? 'Seleção fora do filtro.' : 'Ordem do guia'}</small>
      <button className="botao" onClick={() => filtrar({})}>Limpar filtros</button>
    </div> : <div className="acoes-lista"><BotoesDeOrdem {...ordem} indice={registros.indexOf(atual!)} /></div>}
    {!linhas.length && <p className="dica">{filtrando ? 'Nenhum resultado.' : central ? 'Adicione o primeiro item.' : 'Crie uma lista para começar.'}</p>}
    <div className="registros">
      <Ordenacao {...ordem} total={filtrando ? 0 : ordem.total}>{linha => linhas.map(({ r, posicao, problema, total }) =>
        linha(posicao, <div className="registro-selecionavel">
          <input type="checkbox" aria-label={'Selecionar ' + (central ? texto(r.texto) : nome(r))}
            checked={marcados.has(chave(r))} onChange={e => marcar([r], e.currentTarget.checked)} />
          <button className="registro" data-checklist={chave(r)} aria-current={atual === r} onClick={() => selecionar(r)}>
            <Resumo registro={r} {...{ central, problema, total }} edicoes={central ? undefined : edicoes} />
          </button>
        </div>, chave(r)))}</Ordenacao>
    </div>
  </section>;
}

function Edicoes({ lista, indice, mudar }: {
  lista: ObjetoJson;
  indice: IndiceChecklist;
  mudar: (edicoes?: string[]) => void;
}) {
  const { edicoes, publicadas, referencias } = indice;
  const pedirConfirmacao = usarConfirmacao();
  const todas = lista.edicoes === undefined;
  const atuais = todas ? edicoes.map(e => texto(e.id)) : ids(lista.edicoes);
  const refs = referencias(lista);
  async function aplicar(nova?: string[]) {
    const ocultas = edicoes.filter(e => aplica(lista, e) && nova && !nova.includes(texto(e.id)));
    const afetados = refs.filter(r => r.tipo !== 'Conquista');
    if (ocultas.length && afetados.length && !await pedirConfirmacao('A lista e seus itens ficarão indisponíveis em ' +
      ocultas.map(nome).join(', ') + '. Revise os ' + afetados.length + ' vínculos de roteiro e mapa. Continuar?')) return;
    mudar(nova);
  }
  return <details open data-campo="edicoes">
    <summary>{cobertura(lista, edicoes)}</summary>
    <div className="vinculos">
      <label className="check"><input type="checkbox" checked={todas} onChange={e => aplicar(e.currentTarget.checked ? undefined : atuais)} />
        Todas, inclusive futuras</label>
      {edicoes.map(e => {
        const id = texto(e.id);
        return <label className="check" key={chave(e)}><input type="checkbox" checked={aplica(lista, e)}
          onChange={ev => aplicar(ev.currentTarget.checked ? [...atuais, id] : atuais.filter(v => v !== id))} />{nome(e)}</label>;
      })}
      {atuais.filter(id => !edicoes.some(e => e.id === id)).map(id =>
        <button className="botao" key={id} onClick={() => aplicar(atuais.filter(v => v !== id))}>Retirar edição inexistente · {id}</button>)}
      {publicadas.has(lista.id) && <small>Preserve a cobertura publicada.</small>}
      {!todas && !atuais.length && <small className="texto-erro">Selecione uma edição ou marque todas.</small>}
    </div>
  </details>;
}

function Conquistas({ lista, projeto, indice, executar, abrir }: {
  lista: ObjetoJson;
  projeto: ProjetoDeGuia;
  indice: IndiceChecklist;
  executar: Executar;
  abrir: (id: string) => void;
}) {
  const [busca, pesquisar] = useState('');
  const metas = registros(projeto.rascunho, 'conquistas').filter(m => corresponde(normalizar(busca), m, false));
  return <details data-campo="listas">
    <summary>Associar conquistas</summary>
    <div className="bloco-campos">
      <input type="search" placeholder="Título ou ID da conquista" aria-label="Pesquisar conquistas"
        value={busca} onChange={e => pesquisar(e.currentTarget.value)} />
      <div className="vinculos">
        {!metas.length && <small>Nenhuma conquista encontrada.</small>}
        {metas.map(meta => {
          const vinculada = ids(meta.listas).includes(texto(lista.id));
          const ausentes = edicoesAusentes(indice.edicoes, lista, meta);
          return <div key={chave(meta)} className="linha-acao">
            <label className="check">
              <input type="checkbox" checked={vinculada} disabled={!vinculada && !!ausentes.length}
                onChange={() => executar(() => vincularLista(projeto, lista, meta))} />
              <span>{nome(meta)}
                {!!ausentes.length && <small className="texto-erro">Indisponível em {ausentes.map(nome).join(', ')}</small>}
              </span>
            </label>
            <button className="botao" onClick={() => abrir(texto(meta.id))}>Editar</button>
          </div>;
        })}
      </div>
    </div>
  </details>;
}

function Vinculos({ refs, abrir, roteiro, lista, edicoes }: {
  refs: Referencia[];
  abrir: (id: string) => void;
  roteiro: (capitulo: ObjetoJson, passo?: ObjetoJson) => void;
  lista: ObjetoJson;
  edicoes: ObjetoJson[];
}) {
  const { ir, projeto } = usarMidias();
  return <details open>
    <summary>Referências ({refs.length})</summary>
    <div className="vinculos">
      {!refs.length && <small>Sem referências encontradas.</small>}
      {refs.map((ref, i) => {
        if (ref.tipo === 'Mapa') return <button className="registro" key={i} onClick={() => ir(caminhoDoPonto(projeto, ref.ponto))}>
          Mapa · {nome(ref.regiao)} · {nome(ref.ponto)} · {texto(ref.ponto.identificador)}
        </button>;
        if (ref.tipo === 'Conquista') {
          const ausentes = edicoesAusentes(edicoes, lista, ref.meta);
          return <button className="registro" key={i} onClick={() => abrir(texto(ref.meta.id))}>
            Conquista · {nome(ref.meta)}
            {!!ausentes.length && <small className="texto-erro">Indisponível em {ausentes.map(nome).join(', ')}</small>}
          </button>;
        }
        return <button className="registro" key={i} onClick={() => roteiro(ref.capitulo, ref.passo)}>
          {ref.passo ? 'Etapa' : 'Capítulo'} · {nome(ref.capitulo)} {ref.passo && ' · ' + nome(ref.passo)}
        </button>;
      })}
    </div>
  </details>;
}

function Cadastro({ acao, lista, item, indice, fechar, confirmar }: {
  acao: Acao;
  lista?: ObjetoJson;
  item?: ObjetoJson;
  indice: IndiceChecklist;
  fechar: () => void;
  confirmar: (valor: string, destino?: ObjetoJson) => void;
}) {
  const [valor, escrever] = useState(acao === 'duplicar' && lista ? nome(lista) + ' (cópia)' : '');
  const [erro, avisar] = useState('');
  const { edicoes, listas } = indice;
  const lote = acao === 'lote';
  const previa = useMemo(() => lote && lista ? preverItens(indice, lista, valor) : [], [lote, lista, indice, valor]);
  const destino = acao === 'mover' ? listas.find(l => String(chave(l)) === valor) : undefined;
  const titulos = {
    lista: 'Nova lista', item: 'Novo item', lote: 'Adicionar vários itens',
    duplicar: item ? 'Duplicar item' : 'Duplicar lista', remover: item ? 'Excluir item' : 'Excluir lista',
    mover: 'Mover para outra lista',
  };
  const campo = acao === 'lista' || acao === 'duplicar' && !item;
  const podeConfirmar = lote ? previa.length > 0 : acao === 'mover' ? !!destino :
    acao === 'remover' || acao === 'duplicar' && !!item || ehTexto(valor);
  return <Dialogo titulo={titulos[acao]} fechar={fechar}>
    <form className="formulario-dialogo cadastro-checklist" onSubmit={e => {
      e.preventDefault();
      if (!podeConfirmar) return;
      try { confirmar(valor, destino); } catch (erro) { avisar(mensagemDeErro(erro)); }
    }}>
      {campo && <label>Título<input autoFocus value={valor} onChange={e => escrever(e.currentTarget.value)} /></label>}
      {acao === 'duplicar' && <p className="dica">A cópia recebe novos IDs. Recrie as associações necessárias com conquistas, roteiro e mapa.</p>}
      {acao === 'item' && <label>Texto<textarea autoFocus rows={3} value={valor} onChange={e => escrever(e.currentTarget.value)} /></label>}
      {lote && <div className="bloco-campos">
        <label>Um item por linha<textarea autoFocus rows={6} value={valor} onChange={e => escrever(e.currentTarget.value)} /></label>
        <small>Prévia · {previa.length} itens · {previa.filter(v => v.repetido).length} possíveis duplicidades. Todos serão incluídos.</small>
        <ol className="referencias">{previa.map(({ item, repetido }) => <li key={item.id}>
          {texto(item.texto)} <small>· {item.id}</small> {repetido && <span className="texto-erro">· Texto repetido</span>}
        </li>)}</ol>
      </div>}
      {acao === 'remover' && lista && <p>Excluir {item ? texto(item.texto) : nome(lista) + ' e seus ' + itens(lista.itens).length + ' itens'}?</p>}
      {item && lista && (acao === 'remover' || acao === 'mover') && indice.referencias(lista).length > 0 &&
        <p className="dica">A lista de origem tem vínculos. O item deixará de integrar os objetivos associados a ela.</p>}
      {acao === 'mover' && lista && <>
        <label>Destino<select value={valor} onChange={e => escrever(e.currentTarget.value)}>
          <option value="">Selecione uma lista</option>
          {listas.filter(l => l !== lista).map(l => <option key={chave(l)} value={chave(l)}>{nome(l)} · {cobertura(l, edicoes)}</option>)}
        </select></label>
        {destino && <p className="dica">O item manterá seu ID e passará a integrar os vínculos da lista de destino.
          {' '}{nome(lista)} ({cobertura(lista, edicoes)}) → {nome(destino)} ({cobertura(destino, edicoes)}).</p>}
      </>}
      {item && lista && (acao === 'remover' || acao === 'mover') && itens(lista.itens).length === 1 &&
        <p className="texto-erro">A lista de origem ficará vazia. Adicione um item antes da revisão editorial.</p>}
      {erro && <p role="alert" className="texto-erro">{erro}</p>}
      <div className="acoes-dialogo">
        <button type="button" className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal" disabled={!podeConfirmar}>
          {acao === 'remover' ? 'Excluir' : acao === 'mover' ? 'Mover' : acao === 'duplicar' ? 'Duplicar' : 'Adicionar'}
        </button>
      </div>
    </form>
  </Dialogo>;
}

export function Checklist({ projeto, alterar, selecao, selecionar, abrir, roteiro }: {
  projeto: ProjetoDeGuia;
  alterar: (p: ProjetoDeGuia) => void;
  selecao?: SelecaoChecklist;
  selecionar: (alvo: SelecaoChecklist) => void;
  abrir: (id: string) => void;
  roteiro: (capitulo: ObjetoJson, passo?: ObjetoJson) => void;
}) {
  const { conquistas, capitulos } = fichaDe(projeto.rascunho);
  const mapa = projeto.rascunho.mapa?.mapa;
  const refs = useMemo(() => indexarReferencias(conquistas, capitulos, mapa), [conquistas, capitulos, mapa]);
  const indice = useMemo(() => indexarChecklist(projeto, refs), [projeto, refs]);
  const { listas, referencias, bloqueio, publicados, publicadas } = indice;
  const [filtros, filtrar] = useState<Filtros>({});
  const [filtrosItens, filtrarItens] = useState<Filtros>({});
  const [operacao, dialogo] = useState<{ acao: Acao; projeto: ProjetoDeGuia }>();
  const [lote, abrirLote] = useState<'importar' | 'exportar'>();
  const [selecaoLote, selecionarLote] = useState(new Set<number>());
  const marcados = useMemo(() => new Set(listas.flatMap(l => [l, ...itens(l.itens)]).map(chave)
    .filter(id => selecaoLote.has(id))), [listas, selecaoLote]);
  const totalListas = listas.filter(l => marcados.has(chave(l))).length;
  function marcar(registros: ObjetoJson[], ativo: boolean) {
    const novo = new Set(marcados);
    for (const r of registros) {
      if (ativo) novo.add(chave(r));
      else novo.delete(chave(r));
    }
    selecionarLote(novo);
  }
  const [erro, avisar] = useState('');
  const lista = (selecao?.item && listas.find(l => itens(l.itens).some(v => chave(v) === selecao.item))) ||
    listas.find(l => chave(l) === selecao?.lista) || listas[0];
  const item = itens(lista?.itens).find(v => chave(v) === selecao?.item);
  const protegido = item ? publicados.has(item.id) : lista && publicadas.has(lista.id);
  const motivo = lista && bloqueio(lista, item);
  const problema = item ? indice.problemaItem(item) : lista && indice.problemaLista(lista);
  const acao = operacao?.projeto === projeto ? operacao.acao : undefined;
  const abrirDialogo = (acao: Acao) => dialogo({ acao, projeto });

  function escolher(l: ObjetoJson, v?: ObjetoJson) {
    avisar('');
    if (l !== lista) filtrarItens({});
    selecionar({ lista: chave(l), item: v && chave(v) });
  }
  function executar(operacao: () => ProjetoDeGuia) {
    try {
      alterar(operacao());
      avisar('');
    } catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  function confirmar(valor: string, destino?: ObjetoJson) {
    if (acao === 'lista' || acao === 'duplicar' && !item) {
      const novo = criarLista(projeto, valor, acao === 'duplicar' ? lista : undefined);
      alterar(novo.projeto);
      filtrar({});
      escolher(novo.lista);
    } else if (acao === 'remover') {
      alterar(removerChecklist(projeto, lista, item));
      escolher(lista);
    } else if (acao === 'mover' && item && destino) {
      alterar(transferirItem(projeto, lista, item, destino));
      filtrar({});
      escolher(destino, item);
    } else if (acao === 'item' || acao === 'lote' || acao === 'duplicar' && item) {
      const novo = adicionarItens(projeto, lista, valor, acao === 'duplicar' ? item : undefined);
      alterar(novo.projeto);
      filtrarItens({});
      escolher(lista, novo.item);
    }
    dialogo(undefined);
  }
  function mover(de: number, para: number, origem?: ObjetoJson) {
    executar(() => reordenarChecklist(projeto, de, para, origem));
    if (lista && selecao?.lista !== chave(lista)) escolher(lista, item);
  }

  return <div className="grade-checklist">
    <div className="acoes-lista">
      <button className="botao" onClick={() => abrirLote('importar')}>Importar checklist</button>
      <button className="botao" disabled={!listas.length} onClick={() => abrirLote('exportar')}>Exportar checklist</button>
      {marcados.size > 0 && <>
        <small>{totalListas} listas · {marcados.size - totalListas} itens selecionados</small>
        <button className="botao" onClick={() => abrirLote('exportar')}>Exportar seleção</button>
        {totalListas > 0 && <>
          <button className="botao" onClick={() => executar(() => marcarColecionaveis(projeto, marcados, true))}>Marcar listas como colecionáveis</button>
          <button className="botao" onClick={() => executar(() => marcarColecionaveis(projeto, marcados, false))}>Retirar marca de colecionáveis</button>
        </>}
        <button className="botao" onClick={() => selecionarLote(new Set())}>Limpar seleção</button>
      </>}
    </div>
    {erro && <p className="texto-erro" role="alert">{erro}</p>}
    <Navegacao {...{ indice, lista, filtros, filtrar, mover, marcados, marcar }} central={false} selecionar={l => escolher(l)} criar={abrirDialogo} />
    {lista && <>
      <Navegacao {...{ indice, lista, item, marcados, marcar }} key={chave(lista)} central filtros={filtrosItens} filtrar={filtrarItens}
        mover={(de, para) => mover(de, para, lista)} selecionar={v => escolher(lista, v)} criar={abrirDialogo} />
      <section className="propriedades campos-editor" key={chave(item ?? lista)}>
        <div className="cabecalho-lista">
          <h3>{item ? 'Item' : 'Lista'}</h3>
          {item && <button className="botao" onClick={() => escolher(lista)}>Editar lista</button>}
        </div>
        <small data-campo="id">ID · {texto((item ?? lista).id)} {protegido && '· Importado'}</small>
        {protegido && <p className="dica">Preserve o objetivo publicado. Duplique para criar outro objetivo.</p>}
        {problema && <small className="texto-erro">{problema}</small>}
        {item ? <>
          <small>{nome(lista)} · {cobertura(lista, indice.edicoes)}</small>
          <label data-campo="texto">Texto<textarea rows={5} value={texto(item.texto)} aria-invalid={!ehTexto(item.texto)}
            onChange={e => executar(() => alterarItem(projeto, lista, item, e.currentTarget.value))} /></label>
        </> : <>
          <label data-campo="titulo">Título<input value={texto(lista.titulo)} aria-invalid={!ehTexto(lista.titulo)}
            onChange={e => executar(() => alterarLista(projeto, lista, { titulo: e.currentTarget.value }))} /></label>
          <label className="check" data-campo="colecionaveis">
            <input type="checkbox" checked={lista.colecionaveis === true}
              onChange={e => executar(() => alterarLista(projeto, lista, { colecionaveis: e.currentTarget.checked }))} />Colecionáveis
          </label>
          <p className="dica">Ao vincular esta lista a um capítulo, o guia destaca seus itens em “Colecionáveis deste capítulo”.</p>
          <Edicoes {...{ lista, indice }} mudar={edicoes => executar(() => alterarLista(projeto, lista, { edicoes }))} />
          <Conquistas {...{ lista, projeto, indice, executar, abrir }} />
        </>}
        <Vinculos {...{ lista, abrir, roteiro }} edicoes={indice.edicoes} refs={referencias(lista, item)} />
        <div className="acoes-lista">
          <button className="botao" onClick={() => abrirDialogo('duplicar')}>Duplicar</button>
          {item && listas.length > 1 && <button className="botao" disabled={!!motivo} onClick={() => abrirDialogo('mover')}>Mover para outra lista</button>}
          <button className="botao" disabled={!!motivo} onClick={() => abrirDialogo('remover')}>Excluir</button>
        </div>
        {motivo && <small>{motivo}</small>}
      </section>
    </>}
    {acao && <Cadastro {...{ acao, lista, item, indice, confirmar }} fechar={() => dialogo(undefined)} />}
    {lote && <Suspense fallback={<Dialogo titulo="Carregando checklist" fechar={() => abrirLote(undefined)}>
      <button className="botao" onClick={() => abrirLote(undefined)}>Cancelar</button>
    </Dialogo>}>
      {lote === 'importar' ? <ImportarChecklist projeto={projeto} alterar={alterar} fechar={() => abrirLote(undefined)} /> :
        <ExportarChecklist projeto={projeto} selecao={marcados} fechar={() => abrirLote(undefined)} />}
    </Suspense>}
  </div>;
}
