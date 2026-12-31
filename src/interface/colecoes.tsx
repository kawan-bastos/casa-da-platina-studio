import { caminhoDoPonto, mapaDe, pontosDe, tituloMapa } from '../editorial/mapas.ts';
import { usarMidias } from './imagem.tsx';
import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { dependencias, duplicarConquista, fichaDe, graus, guardarRegistro, ids, itens, listarConquistas, moverConquista, nome, origem, plataformas, registros, removerRegistro, sugerirId, sincronizarPlataformas, texto, type Colecao, type Filtros } from '../editorial/editores.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import type { ObjetoJson } from '../editorial/json.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { Dialogo } from './dialogo.tsx';
import { Conquista, Edicao, Opcoes } from './propriedades.tsx';

const LoteConquistas = lazy(() => import('./lote-conquistas.tsx'));
const nomes = { edicoes: 'edição', expansoes: 'expansão', conquistas: 'conquista' };
const rotulos = { edicoes: 'Rótulo', expansoes: 'Título', conquistas: 'Título' };
const padrao = { steam: 'Steam · PC', xbox: 'Xbox', playstation: 'PlayStation · PS4' };

function Cadastro({ tipo, lista, anterior, concluir, fechar }: {
  tipo: Colecao;
  lista: ObjetoJson[];
  anterior?: ObjetoJson;
  concluir: (campos: ObjetoJson) => void;
  fechar: () => void;
}) {
  const [plataforma, setPlataforma] = useState<keyof typeof plataformas>('steam');
  const [titulo, setTitulo] = useState(tipo === 'edicoes' ? padrao.steam : '');
  const [manual, setManual] = useState<string>();
  const [erro, setErro] = useState('');
  const id = manual ?? (anterior ? texto(anterior.id) : titulo.trim() ? sugerirId(titulo, lista) : '');
  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!anterior && !titulo.trim()) return setErro('Informe um título.');
    try {
      concluir(anterior ? { id } : tipo === 'edicoes' ? { id, plataforma, rotulo: titulo.trim() } : { id, titulo: titulo.trim() });
      fechar();
    } catch (erro) { setErro(mensagemDeErro(erro)); }
  }
  return <Dialogo titulo={anterior ? 'Alterar identificador' : 'Nova ' + nomes[tipo]} fechar={fechar}>
    <form className="formulario-dialogo" onSubmit={enviar}>
      {!anterior && tipo === 'edicoes' && <label>Plataforma<select value={plataforma} onChange={e => {
        const chave = e.currentTarget.value as keyof typeof plataformas;
        setPlataforma(chave);
        setTitulo(padrao[chave]);
      }}>{Object.entries(plataformas).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>}
      {!anterior && <label>{rotulos[tipo]}<input autoFocus required value={titulo} onChange={e => setTitulo(e.currentTarget.value)} /></label>}
      <label>Identificador<input required autoFocus={!!anterior} maxLength={100} value={id} onChange={e => setManual(e.currentTarget.value)} /></label>
      <p className="dica">O ID vincula o registro às referências internas e ao progresso dos jogadores. Mantenha-o estável após publicar.</p>
      {erro && <p role="alert" className="texto-erro">{erro}</p>}
      <div className="acoes-dialogo"><button type="button" className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal">{anterior ? 'Aplicar' : 'Criar'}</button></div>
    </form>
  </Dialogo>;
}

function FiltrosDaLista({ ficha, filtros, mudar }: { ficha: ObjetoJson; filtros: Filtros; mudar: (f: Filtros) => void }) {
  const campo = (chave: keyof Filtros) => ({
    value: filtros[chave] ?? '',
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => mudar({ ...filtros, [chave]: e.currentTarget.value }),
  });
  return <>
    <div className="linha-acao">
      <input type="search" aria-label="Pesquisar conquistas" placeholder="Buscar título ou ID" value={filtros.busca ?? ''} onChange={e => mudar({ ...filtros, busca: e.currentTarget.value })} />
      <select aria-label="Ordem de visualização" {...campo('ordem')}>
        <option value="">Ordem do guia</option><option value="titulo">Por título</option><option value="id">Por ID</option>
      </select>
    </div>
    <details className="filtros">
      <summary>Filtros</summary>
      <div className="grade-filtros">
        <select aria-label="Plataforma" {...campo('plataforma')}><option value="">Todas as plataformas</option>
          {Object.entries(plataformas).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select>
        <select aria-label="Edição" {...campo('edicao')}><option value="">Todas as edições</option><Opcoes registros={itens(ficha.edicoes)} /></select>
        <select aria-label="Expansão" {...campo('expansao')}><option value="">Base e expansões</option>
          <option value="*">Jogo base</option><Opcoes registros={itens(ficha.expansoes)} /></select>
        <select aria-label="Grau" {...campo('grau')}><option value="">Todos os graus</option>{graus.map(g => <option key={g}>{g}</option>)}</select>
        <select aria-label="Estado" {...campo('estado')}><option value="">Todos os estados</option>
          <option value="ocultas">Ocultas</option><option value="incompletas">Incompletas</option><option value="steam">Steam pendente</option>
          <option value="sem-icone">Sem ícone</option>
        </select>
        <button className="botao" onClick={() => mudar({})}>Limpar filtros</button>
      </div>
    </details>
  </>;
}

export function Colecoes({ projeto, tipo, alterar, alvo, posicao, selecionar, abrirRoteiro, abrirChecklist }: {
  projeto: ProjetoDeGuia;
  tipo: Colecao;
  alterar: (p: ProjetoDeGuia) => void;
  alvo: string;
  posicao?: number;
  abrirRoteiro: (id: string, passo?: string) => void;
  abrirChecklist: (lista: ObjetoJson) => void;
  selecionar: (id: string) => void;
}) {
  const { ir } = usarMidias();
  const [filtros, setFiltros] = useState<Filtros>({});
  const [dialogo, setDialogo] = useState<'novo' | 'id' | 'remover' | 'plataforma' | 'importar' | 'exportar' | 'editar'>();
  const [selecao, marcar] = useState(new Set<string>());
  const [plataforma, setPlataforma] = useState('');
  const [erro, setErro] = useState('');
  const dados = projeto.rascunho;
  const ficha = fichaDe(dados);
  const lista = registros(dados, tipo);
  const expansoes = itens(ficha.expansoes);
  const bruto = ficha[tipo];
  const selecionado = posicao !== undefined && Array.isArray(bruto) ? bruto[posicao] : undefined;
  const item = lista.find(r => r === selecionado && r.id === alvo) ?? lista.find(r => r.id === alvo) ?? lista[0];
  const indice = lista.indexOf(item);
  const original = projeto.original && registros(projeto.original, tipo).find(r => r.id === item?.id);
  const refs = item ? dependencias(dados, tipo, texto(item.id)) : [];
  const conquistas = tipo === 'conquistas';
  const edicoes = tipo === 'edicoes';
  const locais = useMemo(() => new Set(projeto.biblioteca?.filter(m => 'dados' in m).map(m => m.referencia)), [projeto.biblioteca]);
  const linhas = useMemo(() => conquistas ? listarConquistas(ficha, filtros, locais) : [], [ficha, filtros, conquistas, locais]);
  const visiveis = conquistas ? linhas.map(l => l.meta) : lista;
  const selecionadas = lista.filter(r => selecao.has(texto(r.id)));
  const podeMover = !Object.values(filtros).some(Boolean);
  const campo = edicoes ? 'rotulo' : 'titulo';
  const fechar = () => setDialogo(undefined);

  function concluirLote(novo: ProjetoDeGuia) {
    alterar(novo);
    marcar(new Set());
    fechar();
  }

  function escolher(id: string) {
    setErro('');
    selecionar(id);
  }
  function executar(acao: () => ProjetoDeGuia) {
    try {
      alterar(acao());
      setErro('');
    } catch (erro) { setErro(mensagemDeErro(erro)); }
  }
  function mudar(campos: Parameters<typeof guardarRegistro>[3]) {
    if (edicoes && campos.plataforma && campos.plataforma !== item.plataforma) {
      setPlataforma(texto(campos.plataforma));
      setDialogo('plataforma');
      return;
    }
    executar(() => guardarRegistro(projeto, tipo, item, campos));
  }
  function incluir(novo: ProjetoDeGuia, id: string) {
    alterar(novo);
    setFiltros({});
    escolher(id);
  }

  return <div className="colecoes">
    <section className="lista-editor">
      <div className="cabecalho-lista">
        <small>{visiveis.length} de {lista.length} {lista.length === 1 ? nomes[tipo] : tipo === 'edicoes' ? 'edições' : tipo === 'expansoes' ? 'expansões' : 'conquistas'}</small>
        <button className="botao principal" onClick={() => setDialogo('novo')}>Nova {nomes[tipo]}</button>
      </div>
      {conquistas && <div className="acoes-lista">
        <button className="botao" onClick={() => setDialogo('importar')}>Importar conquistas</button>
        <button className="botao" disabled={!lista.length} onClick={() => setDialogo('exportar')}>Exportar conquistas</button>
      </div>}
      {edicoes && <div className="bloco-campos">
        <p className="dica">Cada edição pertence a uma família. PS4 e PS5, por exemplo, compartilham PlayStation.</p>
        {dados.catalogo && <div className="linha-acao"><small>Catálogo · {ids(dados.catalogo.plataformas).join(', ') || 'Sem plataformas'}</small>
          <button className="botao" onClick={() => alterar(sincronizarPlataformas(projeto))}>Sincronizar</button></div>}
      </div>}
      {conquistas && lista.length > 0 && <FiltrosDaLista ficha={ficha} filtros={filtros} mudar={setFiltros} />}
      {conquistas && lista.length > 0 && <div className="acoes-lista">
        <button className="botao" disabled={!visiveis.length} onClick={() => marcar(new Set([...selecao, ...visiveis.map(r => texto(r.id))]))}>Selecionar visíveis</button>
        {selecionadas.length > 0 && <>
          <button className="botao" onClick={() => marcar(new Set())}>Limpar seleção</button>
          <button className="botao" onClick={() => setDialogo('editar')}>Editar {selecionadas.length} selecionadas</button>
        </>}
      </div>}
      {!visiveis.length && <p className="dica">{lista.length ? 'Nenhum resultado. Ajuste a pesquisa ou os filtros.' :
        conquistas ? 'Cadastre a primeira conquista e defina em quais edições ela aparece.' :
        edicoes ? 'Adicione uma edição para cada versão do jogo que o guia cobre.' : 'Adicione uma expansão para separar suas conquistas das do jogo base.'}</p>}
      <div className="registros">
        {visiveis.map((r, i) => {
          const linha = linhas[i];
          const expansao = expansoes.find(e => e.id === r.expansao);
          const id = texto(r.id);
          return <div key={id + '-' + i} className={conquistas ? 'registro-selecionavel' : undefined}>
            {conquistas && <input type="checkbox" aria-label={'Selecionar ' + nome(r) + ' · ' + id} checked={selecao.has(id)}
              onChange={e => {
                const nova = new Set(selecao);
                if (e.currentTarget.checked) nova.add(id);
                else nova.delete(id);
                marcar(nova);
              }} />}
            <button className="registro" aria-current={r === item} onClick={() => escolher(id)}>
            <span className="linha-registro">
              <strong>{nome(r)}</strong><small>{texto(r.id)}</small>
            </span>
            {linha ? <>
              <small>{r.edicoes === undefined ? 'Todas as edições' : linha.aplicaveis.map(nome).join(', ') || 'Sem edição'} · {expansao ? nome(expansao) : 'Jogo base'}</small>
              <small className="detalhes-registro">{[texto(r.grau), r.gamerscore ? r.gamerscore + ' G' : '', r.oculta ? 'Oculta' : '',
                linha.aplicaveis.some(e => e.platina === r.id) ? 'Meta de platina' : '', !r.icone ? 'Sem ícone' : '', linha.problema, linha.steam ? 'Steam pendente' : ''].filter(Boolean).join(' · ')}</small>
              {!linha.problema && !linha.steam && <small className="preenchida">Campos preenchidos</small>}
            </> : <small>{edicoes ? plataformas[texto(r.plataforma) as keyof typeof plataformas] : dependencias(dados, tipo, texto(r.id)).length + ' vínculos'}</small>}
            </button>
          </div>;
        })}
      </div>
    </section>
    {item && <section className="propriedades campos-editor">
      <div className="cabecalho-lista"><h3>Propriedades</h3><small>{origem(projeto, tipo, item)}</small></div>
      <label data-campo={campo}>{rotulos[tipo]}<input value={texto(item[campo])} onChange={e => mudar({ [campo]: e.currentTarget.value })} /></label>
      {!conquistas && !texto(item[campo]).trim() && <small className="texto-erro">Preencha este campo.</small>}
      <div className="linha-acao"><small>ID · {texto(item.id)} {original && '· protegido'}</small>
        {!original && <button className="botao" disabled={refs.length > 0} onClick={() => setDialogo('id')}>Alterar ID</button>}
      </div>
      {erro && <p className="texto-erro" role="alert">{erro}</p>}
      {conquistas && <Conquista key={texto(item.id)} {...{ ficha, item, original, mudar, abrirChecklist, locais }} />}
      {conquistas && itens(ficha.capitulos).some(c => c.id === item.capitulo) && <div className="acoes-lista">
        <button className="botao" onClick={() => abrirRoteiro(texto(item.capitulo))}>Abrir capítulo</button>
        {ids(item.passos).map((id, i) => <button key={id} className="botao"
          disabled={!itens(itens(ficha.capitulos).find(c => c.id === item.capitulo)?.passos).some(p => p.id === id)}
          onClick={() => abrirRoteiro(texto(item.capitulo), id)}>
          {i === 0 ? 'Ver no roteiro' : 'Abrir etapa ' + (i + 1)}
        </button>)}
      </div>}
      {edicoes && <Edicao key={texto(item.id)} {...{ ficha, item, original, mudar }} />}
      {refs.length > 0 && <details open={tipo === 'expansoes'}>
        <summary>Referências diretas ({refs.length})</summary>
        <ul className="referencias">{refs.filter(ref => !conquistas || !ref.startsWith('Mapa · ')).map((ref, i) => <li key={i}>{ref}</li>)}
          {conquistas && pontosDe(mapaDe(projeto)).filter(pt => ids(pt.conquistas).includes(texto(item.id))).map((pt, i) =>
            <li key={'mapa-' + i}><button className="botao" onClick={() => ir(caminhoDoPonto(projeto, pt))}>Mapa · {tituloMapa(pt)}</button></li>)}
        </ul>
      </details>}
      {!original && refs.length > 0 && <p className="dica">Resolva os vínculos antes de remover ou mudar o ID.</p>}
      <div className="acoes-lista">
        {conquistas && <>
          <button className="botao" onClick={() => executar(() => {
            const novo = duplicarConquista(projeto, item);
            setFiltros({});
            escolher(texto(registros(novo.rascunho, tipo).at(-1)?.id));
            return novo;
          })}>Duplicar</button>
          <button className="botao" disabled={!podeMover || indice === 0} onClick={() => executar(() => moverConquista(projeto, item, -1))}>Subir</button>
          <button className="botao" disabled={!podeMover || indice === lista.length - 1} onClick={() => executar(() => moverConquista(projeto, item, 1))}>Descer</button>
        </>}
        {!original && <button className="botao" disabled={refs.length > 0} onClick={() => setDialogo('remover')}>Remover</button>}
      </div>
      {conquistas && <p className="dica">Subir e descer alteram a ordem exportada. Use a ordem do guia sem filtros para reorganizar.</p>}
    </section>}
    {(dialogo === 'importar' || dialogo === 'exportar' || dialogo === 'editar') && <Suspense fallback={<Dialogo titulo="Carregando conquistas" fechar={fechar}><button className="botao" onClick={fechar}>Cancelar</button></Dialogo>}>
      <LoteConquistas modo={dialogo} projeto={projeto} fechar={fechar} alterar={concluirLote} selecionadas={selecionadas} visiveis={visiveis} />
    </Suspense>}
    {(dialogo === 'novo' || dialogo === 'id') && <Cadastro tipo={tipo} lista={lista} anterior={dialogo === 'id' ? item : undefined}
      fechar={fechar} concluir={campos => incluir(guardarRegistro(projeto, tipo, dialogo === 'id' ? item : undefined, campos), texto(campos.id))} />}
    {dialogo === 'plataforma' && <Dialogo titulo="Trocar plataforma?" fechar={fechar}>
      <p>A edição passará para {plataformas[plataforma as keyof typeof plataformas]}. O catálogo será atualizado.</p>
      <p className="dica">Confira as conquistas, os checklists e o progresso associado a este ID. Desvincule a platina e a integração Steam antes da troca.</p>
      <div className="acoes-dialogo"><button className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal" onClick={() => {
          executar(() => guardarRegistro(projeto, tipo, item, { plataforma }));
          fechar();
        }}>Trocar plataforma</button></div>
    </Dialogo>}
    {dialogo === 'remover' && item && <Dialogo titulo={'Remover ' + nomes[tipo] + '?'} fechar={fechar}>
      <p>{nome(item)} · {texto(item.id)}</p>
      {edicoes && <p className="dica">As conquistas e os checklists compartilhados perderão esta edição. O catálogo será atualizado. Confira o impacto sobre o progresso, a platina e a integração Steam.</p>}
      <div className="acoes-dialogo"><button className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal" onClick={() => { executar(() => removerRegistro(projeto, tipo, item)); fechar(); }}>Remover</button></div>
    </Dialogo>}
  </div>;
}
