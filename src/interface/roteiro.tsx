import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { acrescentarAviso } from '../editorial/roteiro.ts';
import { ehTexto } from '../validacao-do-guia-online.ts';
import { ids, nome, registros, sugerirId, texto, type Campos } from '../editorial/editores.ts';
import type { ObjetoJson } from '../editorial/json.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { alterarCapitulo, alterarPasso, buscarRoteiro, capitulosDe, chave, criarCapitulo, criarPasso, identificarPasso, impedimento, passosDe, pendencia, publicado, referencias, removerDoRoteiro, reorganizar, transferirPasso } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import type { EditorProps } from './edicao.tsx';
import { Dialogo } from './dialogo.tsx';
import { BotoesDeOrdem, Ordenacao, TextosOrdenados } from './ordenacao.tsx';
import { Opcoes } from './propriedades.tsx';
import { Referencias } from './referencias.tsx';
import { MidiaEtapa } from './midia-etapa.tsx';

export type Selecao = { capitulo: number; passo?: number };
const ImportarRoteiro = lazy(() => import('./importar-roteiro.tsx'));
const ExportarRoteiro = lazy(() => import('./exportar-roteiro.tsx'));
type Acao = 'capitulo' | 'passo' | 'duplicar' | 'identificar' | 'remover' | 'transferir';

function Lista({ lista, atual, etapa, selecionar, criar, mover, marcados, marcar }: {
  marcados: Set<number>;
  marcar: (id: number) => void;
  lista: ObjetoJson[];
  atual?: ObjetoJson;
  etapa?: boolean;
  selecionar: (item: ObjetoJson) => void;
  criar: () => void;
  mover: (de: number, para: number) => void;
}) {
  const indice = atual ? lista.indexOf(atual) : -1;
  const painel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const area = painel.current;
    const botao = area?.querySelector<HTMLElement>('[aria-current=true]');
    if (!area || !botao) return;
    const pos = botao.getBoundingClientRect();
    const limite = area.getBoundingClientRect();
    if (pos.top < limite.top) area.scrollTop += pos.top - limite.top;
    if (pos.bottom > limite.bottom) area.scrollTop += pos.bottom - limite.bottom;
  }, [indice]);
  const ordem = { total: lista.length, indice, mover };
  return <section className="lista-editor">
    <div className="cabecalho-lista">
      <h3>{etapa ? 'Etapas' : 'Capítulos'} <small>{lista.length}</small></h3>
      <button className="botao principal" onClick={criar}>{etapa ? 'Nova etapa' : 'Novo capítulo'}</button>
    </div>
    <div className="registros" ref={painel}>
      <Ordenacao {...ordem}>{linha => lista.map((item, i) => {
        const problema = pendencia(item, !!etapa);
        return linha(i, <div className="registro-selecionavel">
          <input type="checkbox" aria-label={'Selecionar ' + nome(item)} checked={marcados.has(chave(item))}
            onChange={() => marcar(chave(item))} />
          <button className="registro" aria-current={item === atual} onClick={() => selecionar(item)}>
          <strong>{i + 1}. {texto(item.titulo) || 'Sem título'}</strong>
          <small>{[!etapa && passosDe(item).length + ' etapas', item.aviso && 'Aviso', problema].filter(Boolean).join(' · ')}</small>
          </button>
        </div>, chave(item));
      })}</Ordenacao>
    </div>
    {lista.length > 1 && <div className="acoes-lista"><BotoesDeOrdem {...ordem} /></div>}
  </section>;
}

function Busca({ capitulos, ir }: { capitulos: ObjetoJson[]; ir: (c: ObjetoJson, passo?: ObjetoJson) => void }) {
  const [busca, pesquisar] = useState('');
  const resultados = useMemo(() => buscarRoteiro(capitulos, busca), [capitulos, busca]);
  return <div className="busca-roteiro">
    <input type="search" value={busca} aria-label="Pesquisar roteiro" placeholder="Pesquisar títulos, locais, instruções e avisos"
      onChange={e => pesquisar(e.currentTarget.value)} onKeyDown={e => {
        if (e.key === 'Escape') pesquisar('');
        if (e.key === 'Enter' && resultados.length) {
          ir(resultados[0].capitulo, resultados[0].passo);
          pesquisar('');
        }
      }} />
    {busca.trim() && <div className="resultados-roteiro">
      <small>{resultados.length} resultados</small>
      {resultados.map(({ capitulo, passo, trecho }) => <button key={chave(passo ?? capitulo)} className="registro"
        onClick={() => { ir(capitulo, passo); pesquisar(''); }}>
        <strong>{nome(capitulo)} {passo && ' / ' + nome(passo)}</strong>
        <small>{trecho}</small>
      </button>)}
    </div>}
  </div>;
}

function Operacao({ acao, capitulos, capitulo, passo, concluir, fechar }: {
  acao: Acao;
  capitulos: ObjetoJson[];
  capitulo?: ObjetoJson;
  passo?: ObjetoJson;
  concluir: (valor: string) => void;
  fechar: () => void;
}) {
  const etapa = acao === 'passo' || acao !== 'capitulo' && !!passo;
  const item = passo ?? capitulo;
  const tipo = etapa ? 'etapa' : 'capítulo';
  const [valor, definir] = useState(acao === 'duplicar' && item ? nome(item) + ' (cópia)' :
    acao === 'identificar' && passo && capitulo ? sugerirId(texto(passo.titulo), passosDe(capitulo)) : '');
  const [erro, avisar] = useState('');
  const titulos = { capitulo: 'Novo capítulo', passo: 'Nova etapa', duplicar: 'Duplicar ' + tipo,
    remover: 'Remover ' + tipo + '?', identificar: 'Atribuir ID à etapa', transferir: 'Mover para outro capítulo' };
  return <Dialogo titulo={titulos[acao]} fechar={fechar}>
    <form className="formulario-dialogo" onSubmit={e => {
      e.preventDefault();
      if (!valor.trim() && acao !== 'remover') return avisar('Preencha o campo.');
      try {
        concluir(valor.trim());
        fechar();
      } catch (erro) { avisar(mensagemDeErro(erro)); }
    }}>
      {acao === 'remover' ? <p>{item && nome(item)} {!passo && capitulo && '· ' + passosDe(capitulo).length + ' etapas'}</p> :
        acao === 'transferir' ? <label>Capítulo de destino<select required value={valor} onChange={e => definir(e.currentTarget.value)}>
          <option value="">Escolha o destino</option><Opcoes registros={capitulos.filter(c => c !== capitulo)} />
        </select></label> :
        <label>{acao === 'identificar' ? 'Identificador' : 'Título'}<input required autoFocus value={valor}
          maxLength={acao === 'identificar' ? 100 : undefined} onChange={e => definir(e.currentTarget.value)} /></label>}
      {acao === 'identificar' && <p className="dica">O ID ficará protegido. Preserve o título se houver vínculos legados. As conquistas e os mapas manterão as referências atuais.</p>}
      {acao === 'duplicar' && <p className="dica">A cópia recebe novos IDs. Revise as referências e a mídia. Listas, itens, conquistas e marcadores permanecem no original.</p>}
      {acao === 'transferir' && <p className="dica">A etapa entra no fim do destino com o mesmo ID. Confira a ordem e a expansão do capítulo.</p>}
      {erro && <p className="texto-erro" role="alert">{erro}</p>}
      <div className="acoes-dialogo">
        <button className="botao" type="button" onClick={fechar}>Cancelar</button>
        <button className="botao principal">{acao === 'remover' ? 'Remover' : acao === 'duplicar' ? 'Duplicar' : acao === 'transferir' ? 'Mover' : acao === 'identificar' ? 'Atribuir' : 'Criar'}</button>
      </div>
    </form>
  </Dialogo>;
}

export function Roteiro({ projeto, alterar, selecao, selecionar, abrir, abrirChecklist }: EditorProps & {
  selecao?: Selecao;
  selecionar: (alvo: Selecao) => void;
  abrir: (id: string) => void;
  abrirChecklist: (lista: ObjetoJson, item?: ObjetoJson) => void;
}) {
  const [acao, dialogo] = useState<Acao>();
  const [lote, abrirLote] = useState<'importar' | 'exportar' | 'contexto' | 'aviso'>();
  const [selecaoLote, selecionarLote] = useState(new Set<number>());
  const [aviso, escreverAviso] = useState('');
  const [erro, avisar] = useState('');
  const capitulos = useMemo(() => capitulosDe(projeto), [projeto]);
  const marcados = useMemo(() => new Set(capitulos.flatMap(c => [c, ...passosDe(c)]).map(chave)
    .filter(id => selecaoLote.has(id))), [capitulos, selecaoLote]);
  function marcar(id: number) {
    const novo = new Set(marcados);
    if (novo.has(id)) novo.delete(id);
    else novo.add(id);
    selecionarLote(novo);
  }
  function fecharLote() {
    abrirLote(undefined);
    escreverAviso('');
  }
  const capitulo = capitulos.find(c => chave(c) === selecao?.capitulo)
    ?? (selecao?.passo ? capitulos.find(c => passosDe(c).some(p => chave(p) === selecao.passo)) : undefined)
    ?? capitulos[0];
  const etapas = capitulo ? passosDe(capitulo) : [];
  const passo = etapas.find(p => chave(p) === selecao?.passo);
  const item = passo ?? capitulo;
  const refs = capitulo && referencias(projeto, capitulo, passo);
  const bloqueio = capitulo && impedimento(projeto, capitulo, passo, refs);
  const protegido = capitulo && publicado(projeto, capitulo, passo);
  const pendente = item && pendencia(item, !!passo);
  const local = passo ? 'onde' : 'local';

  function ir(c: ObjetoJson, p?: ObjetoJson) {
    avisar('');
    selecionar({ capitulo: chave(c), passo: p && chave(p) });
  }
  function executar(operacao: () => ProjetoDeGuia) {
    try {
      alterar(operacao());
      avisar('');
    } catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  function mudar(campos: Campos) {
    executar(() => passo ? alterarPasso(projeto, capitulo, passo, campos) : alterarCapitulo(projeto, capitulo, campos));
  }
  function concluir(valor: string) {
    avisar('');
    if (acao === 'identificar' && passo) return alterar(identificarPasso(projeto, capitulo, passo, valor));
    if (acao === 'remover') {
      alterar(removerDoRoteiro(projeto, capitulo, passo));
      if (passo) ir(capitulo);
      return;
    }
    if (acao === 'transferir' && passo) {
      const destino = capitulos.find(c => c.id === valor)!;
      alterar(transferirPasso(projeto, capitulo, passo, destino));
      ir(destino, passo);
      return;
    }
    if (acao === 'passo' || acao === 'duplicar' && passo) {
      const novo = criarPasso(projeto, capitulo, valor, acao === 'duplicar' ? passo : undefined);
      alterar(novo);
      ir(capitulo, passosDe(capitulosDe(novo).find(c => c.id === capitulo.id)!).at(-1));
    } else {
      const novo = criarCapitulo(projeto, valor, acao === 'duplicar' ? capitulo : undefined);
      alterar(novo);
      ir(capitulosDe(novo).at(-1)!);
    }
  }
  function mover(c: ObjetoJson | undefined, de: number, para: number) {
    executar(() => reorganizar(projeto, c, de, para));
    if (!selecao || selecao.capitulo !== chave(capitulo)) ir(capitulo, passo);
  }

  return <div className="roteiro">
    <div className="acoes-lista">
      <button className="botao" onClick={() => abrirLote('importar')}>Importar roteiro</button>
      <button className="botao" disabled={!capitulos.length} onClick={() => abrirLote('exportar')}>Exportar roteiro</button>
      <button className="botao" onClick={() => abrirLote('contexto')}>Exportar contexto editorial</button>
    </div>
    {marcados.size > 0 && <div className="acoes-lista">
      <small>{marcados.size} selecionados</small>
      <button className="botao" onClick={() => abrirLote('aviso')}>Preencher avisos</button>
      <button className="botao" onClick={() => selecionarLote(new Set())}>Limpar seleção</button>
    </div>}
    <Busca capitulos={capitulos} ir={ir} />
    <div className="grade-roteiro">
      <div className="navegacao-roteiro">
        <Lista {...{ marcados, marcar }} lista={capitulos} atual={capitulo} selecionar={c => ir(c)}
          criar={() => dialogo('capitulo')} mover={(de, para) => mover(undefined, de, para)} />
        {capitulo && <Lista {...{ marcados, marcar }} lista={etapas} atual={passo} etapa selecionar={p => ir(capitulo, p)}
          criar={() => dialogo('passo')} mover={(de, para) => mover(capitulo, de, para)} />}
        {capitulos.length > 1 && <p className="dica">A ordem dos capítulos afeta a progressão e pode antecipar spoilers.</p>}
      </div>
      {item ? <section className="propriedades campos-editor" key={chave(item)}>
        <div className="cabecalho-lista">
          <h3>{passo ? 'Etapa ' + (etapas.indexOf(passo) + 1) + ' · ' + nome(capitulo) : 'Capítulo ' + (capitulos.indexOf(capitulo) + 1)}</h3>
          {passo && <button className="botao" onClick={() => ir(capitulo)}>Editar capítulo</button>}
        </div>
        <div className="linha-acao">
          <small>{item.id ? 'ID · ' + texto(item.id) : 'Etapa sem ID'} {protegido && '· Importada'}</small>
          {passo && passo.id === undefined && <button className="botao" onClick={() => dialogo('identificar')}>Atribuir ID</button>}
        </div>
        {protegido && <p className="dica">{passo && (!passo.id || refs?.legadas.length) ? 'O aplicativo pode localizar a etapa pelo título. Confira os vínculos antes de renomear.' :
          'Preserve o objetivo publicado. Para criar outro, duplique este conteúdo.'}</p>}
        {pendente && <small className="texto-erro">{pendente}</small>}
        {erro && <p className="texto-erro" role="alert">{erro}</p>}
        <label data-campo="titulo">Título<input aria-invalid={!ehTexto(item.titulo)} value={texto(item.titulo)}
          onChange={e => mudar({ titulo: e.currentTarget.value })} /></label>
        <label data-campo={local}>Localização<input aria-invalid={!ehTexto(item[local])} value={texto(item[local])}
          onChange={e => mudar({ [local]: e.currentTarget.value })} /></label>
        {!passo && <label data-campo="expansao">Expansão<select value={texto(capitulo.expansao)} onChange={e => mudar({ expansao: e.currentTarget.value || undefined })}>
          <option value="">Jogo base</option><Opcoes registros={registros(projeto.rascunho, 'expansoes')} />
        </select></label>}
        <details data-campo="aviso" open={!!item.aviso}>
          <summary>Aviso {passo ? 'da etapa' : 'do capítulo'}</summary>
          <label className="bloco-campos">Perdíveis, salvamento e pontos de não retorno
            <textarea rows={3} value={texto(item.aviso)} onChange={e => mudar({ aviso: e.currentTarget.value || undefined })} />
          </label>
        </details>
        {passo && <>
          <div data-campo="instrucoes">
            <TextosOrdenados valor={passo.instrucoes} rotulo="Instrução" mudar={instrucoes => mudar({ instrucoes })} />
          </div>
          <label data-campo="conferir">Conferência<textarea rows={3} aria-invalid={!ehTexto(passo.conferir)}
            value={texto(passo.conferir)} onChange={e => mudar({ conferir: e.currentTarget.value })} /></label>
          <MidiaEtapa passo={passo} mudar={mudar} associar={(p, foto) => alterarPasso(p, capitulo, passo, { foto })} />
        </>}
        <Referencias {...{ projeto, capitulo, passo, executar, abrir, refs, abrirChecklist }} mudar={valores => mudar({ [passo ? 'itens' : 'listas']: valores })} />
        <div className="acoes-lista">
          <button className="botao" onClick={() => dialogo('duplicar')}>Duplicar</button>
          {passo && capitulos.length > 1 && <button className="botao" disabled={!!bloqueio || !!ids(passo.itens).length}
            onClick={() => dialogo('transferir')}>Mover para outro capítulo</button>}
          <button className="botao" disabled={!!bloqueio} onClick={() => dialogo('remover')}>Remover {passo ? 'etapa' : 'capítulo'}</button>
        </div>
        {bloqueio && <details>
          <summary>Motivos do bloqueio de remoção {passo && 'e transferência'}</summary>
          <p className="dica">{bloqueio}</p>
        </details>}
        {passo && !bloqueio && !!ids(passo.itens).length && <small>Desvincule os itens para transferir a etapa.</small>}
      </section> : <p className="dica">Crie o primeiro capítulo para organizar as etapas do roteiro.</p>}
    </div>
    {acao && <Operacao {...{ acao, capitulos, capitulo, passo, concluir }} fechar={() => dialogo(undefined)} />}
    <Suspense fallback={<small>Carregando…</small>}>
      {lote === 'importar' && <ImportarRoteiro {...{ projeto, alterar }} fechar={fecharLote} />}
      {(lote === 'exportar' || lote === 'contexto') && <ExportarRoteiro projeto={projeto} selecao={marcados}
        contexto={lote === 'contexto'} fechar={fecharLote} />}
    </Suspense>
    {lote === 'aviso' && <Dialogo titulo="Preencher avisos" fechar={fecharLote}>
      <div className="formulario-dialogo">
        <p>O aviso será aplicado apenas aos capítulos e etapas marcados que ainda não têm aviso.</p>
        <label>Aviso<textarea rows={4} value={aviso} onChange={e => escreverAviso(e.currentTarget.value)} /></label>
        {erro && <p className="texto-erro" role="alert">{erro}</p>}
        <div className="acoes-dialogo">
          <button className="botao" onClick={fecharLote}>Cancelar</button>
          <button className="botao principal" disabled={!aviso.trim()} onClick={() => executar(() => {
            const novo = acrescentarAviso(projeto, marcados, aviso.trim());
            fecharLote();
            return novo;
          })}>Aplicar</button>
        </div>
      </div>
    </Dialogo>}
  </div>;
}
