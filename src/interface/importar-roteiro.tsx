import { useMemo, useState, type ReactNode } from 'react';
import { fichaDe, ids, itens, nome, texto } from '../editorial/editores.ts';
import { camposCapitulo, camposEtapa, contarEtapas, identidade, lerRoteiro, type LoteRoteiro } from '../editorial/intercambio-roteiro.ts';
import { escreverJson, jsonEquivalente, type Json, type ObjetoJson } from '../editorial/json.ts';
import { aplicarRoteiro, revisarRoteiro, type AjustesRoteiro, type Linha, type Vinculo } from '../editorial/lote-roteiro.ts';
import { mapaDe } from '../editorial/mapas.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { capitulosDe, normalizar } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { emDesktop, selecionarArquivo } from '../nativo/arquivos.ts';
import { Dialogo } from './dialogo.tsx';

type Props = { projeto: ProjetoDeGuia; alterar: (p: ProjetoDeGuia) => void; fechar: () => void };
type Revisao = {
  ajustes: AjustesRoteiro;
  mudar: (ajustes: Partial<AjustesRoteiro>) => void;
};

function Pagina<T>({ lista, render }: { lista: T[]; render: (item: T) => ReactNode }) {
  const [pagina, paginar] = useState(0);
  const inicio = Math.min(pagina, Math.max(0, Math.ceil(lista.length / 40) - 1)) * 40;
  return <>
    {lista.slice(inicio, inicio + 40).map(render)}
    {lista.length > 40 && <div className="linha-acao">
      <small>{inicio + 1}–{Math.min(inicio + 40, lista.length)} de {lista.length}</small>
      <button className="botao" disabled={!inicio} onClick={() => paginar(inicio / 40 - 1)}>Anteriores</button>
      <button className="botao" disabled={inicio + 40 >= lista.length} onClick={() => paginar(inicio / 40 + 1)}>Próximas</button>
    </div>}
  </>;
}

function Posicao({ lista, id, ajustes, mudar }: Revisao & { lista: ObjetoJson[]; id: string }) {
  if (!lista.length) return null;
  return <label>Inserir novos registros
    <select value={ajustes.posicoes.get(id) ?? lista.length} onChange={e => {
      mudar({ posicoes: new Map(ajustes.posicoes).set(id, Number(e.currentTarget.value)) });
    }}>
      <option value={lista.length}>Ao final</option>
      {lista.map((v, i) => <option key={i} value={i}>Antes de {i + 1}. {nome(v)} · {texto(v.id) || 'sem ID'}</option>)}
    </select>
  </label>;
}

function exibir(valor: Json | undefined) {
  if (valor === undefined) return 'Ausente';
  if (typeof valor === 'string') return valor;
  return escreverJson(valor, 2);
}

function Comparacao({ linha, campos, ajustes, mudar }: Revisao & { linha: Linha; campos: string[] }) {
  const { anterior, proposta, chave, entrada } = linha;
  const preservados = ajustes.preservar.get(chave) ?? new Set<string>();
  const diferencas = campos.filter(c => entrada[c] !== undefined || anterior && !jsonEquivalente(anterior[c], proposta[c]));
  return <div className="comparacao-lote" data-atual={!!anterior}>
    <strong>Campo</strong>{anterior && <strong>Atual</strong>}<strong>Proposta</strong>
    {diferencas.map(c => <div key={c}>
      <span>{c}
        {anterior && ajustes.atualizacoes && entrada[c] !== undefined && !('tipo' in linha) && <label className="check">
          <input type="checkbox" checked={preservados.has(c)} onChange={e => {
            const campos = new Set(preservados);
            if (e.currentTarget.checked) campos.add(c);
            else campos.delete(c);
            mudar({ preservar: new Map(ajustes.preservar).set(chave, campos) });
          }} />Preservar
        </label>}
      </span>
      {anterior && <span>{exibir(anterior[c])}</span>}
      <span>{exibir(proposta[c])}
        {preservados.has(c) && <small>Arquivo · {exibir(entrada[c])}</small>}
      </span>
    </div>)}
  </div>;
}

function Correcao({ linha, campos, ajustes, mudar }: Revisao & { linha: Linha; campos: string[] }) {
  const atual = ajustes.corrigir.get(linha.chave) ?? {};
  return <div className="campos-lote">
    {campos.map(c => {
      const valor = atual[c] ?? linha.entrada[c];
      const lista = ['listas', 'itens', 'passos'].includes(c);
      return <label key={c}>{c}{lista && ' · IDs separados por vírgulas'}
        <input defaultValue={lista ? ids(valor).join(', ') : texto(valor)} onChange={e => {
          const texto = e.currentTarget.value.trim();
          const corrigido = { ...atual };
          if (!texto) delete corrigido[c];
          else corrigido[c] = lista ? texto.split(',').map(id => id.trim()) : texto;
          mudar({ corrigir: new Map(ajustes.corrigir).set(linha.chave, corrigido) });
        }} />
      </label>;
    })}
  </div>;
}

function Registro({ linha, etapa, ajustes, mudar }: Revisao & { linha: Linha; etapa: boolean }) {
  const { anterior, entrada, opcoes, chave } = linha;
  const escolha = ajustes.destinos.get(chave);
  const refs = etapa ? ['itens'] : ['expansao', 'listas'];
  return <>
    {opcoes.length > 0 && <label>Correspondência no projeto
      <select value={escolha ?? ''} onChange={e => {
        const destinos = new Map(ajustes.destinos);
        if (e.currentTarget.value) destinos.set(chave, e.currentTarget.value);
        else destinos.delete(chave);
        mudar({ destinos });
      }}>
        <option value="">Pelo ID ou posição legada do arquivo</option>
        {entrada.id !== undefined && <option value="novo">Confirmar como novo</option>}
        {opcoes.map((item, i) => entrada.legado !== undefined && item.id !== undefined ? null :
          <option key={i} value={i + 1}>{i + 1}. {nome(item)} · {texto(item.id) || 'sem ID'}</option>)}
      </select>
    </label>}
    {anterior && <small>Destino · {nome(anterior)} · {texto(anterior.id) || 'sem ID'}</small>}
    <Comparacao {...{ linha, ajustes, mudar }} campos={etapa ? camposEtapa : camposCapitulo} />
    {refs.some(c => entrada[c] !== undefined) && <details>
      <summary>Corrigir referências</summary>
      <Correcao {...{ linha, ajustes, mudar }} campos={refs.filter(c => entrada[c] !== undefined)} />
    </details>}
  </>;
}

function Proposta({ linha, ajustes, mudar, children, bloqueada }: Revisao & {
  linha: Linha; children: ReactNode; bloqueada?: boolean;
}) {
  const { entrada, proposta, anterior, erros, avisos, chave, selecionada, alterada } = linha;
  const [aberta, abrir] = useState(false);
  const titulo = nome(proposta) || nome(entrada) || texto(entrada.identificador) || 'Sem título';
  const id = texto(entrada.identificador) || identidade(entrada);
  return <div className="proposta-lote">
    <input type="checkbox" aria-label={'Incluir ' + titulo + ' · ' + id} disabled={bloqueada} checked={selecionada}
      onChange={e => {
        const ignorados = new Set(ajustes.ignorados);
        if (e.currentTarget.checked) ignorados.delete(chave);
        else ignorados.add(chave);
        mudar({ ignorados });
      }} />
    <details onToggle={e => abrir(e.currentTarget.open)}>
      <summary>{titulo} · {id} · {anterior ? alterada ? 'Atualização' : 'Sem alterações' : 'Novo'}
        {linha.destino >= 0 && ' · Posição ' + (linha.destino + 1)}</summary>
      {aberta && children}
      {aberta && avisos.map((v, i) => <p className="dica" key={i}>{v}</p>)}
    </details>
    {erros.map((v, i) => <small className="texto-erro" key={i}>{v}</small>)}
  </div>;
}

function Associacao({ linha, ajustes, mudar }: Revisao & { linha: Vinculo }) {
  const conquista = linha.tipo === 'conquista';
  const campos = conquista ? ['id', 'capitulo', 'passos'] : ['identificador', 'regiao', 'capitulo', 'passo'];
  const dados = { ...linha.entrada, ...ajustes.corrigir.get(linha.chave) };
  return <Proposta {...{ linha, ajustes, mudar }} bloqueada={!ajustes.atualizacoes}>
    <p>{linha.tipo} · {texto(dados.capitulo)} {conquista ? ids(dados.passos).join(', ') : texto(dados.passo)}</p>
    <Correcao {...{ linha, ajustes, mudar, campos }} />
    {linha.anterior && <Comparacao {...{ linha, ajustes, mudar }} campos={conquista ? ['capitulo', 'passos'] :
      ['capitulo', 'passo', 'passosRelacionados']} />}
  </Proposta>;
}

function Revisar({ projeto, alterar, fechar, lote, voltar }: Props & { lote: LoteRoteiro; voltar: () => void }) {
  const [ajustes, definir] = useState<AjustesRoteiro>({
    atualizacoes: false, ignorados: new Set(), preservar: new Map(), destinos: new Map(),
    corrigir: new Map(), posicoes: new Map(), fontes: false,
  });
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('todos');
  const [erro, avisar] = useState('');
  const [abertos, abrir] = useState(new Set<string>());
  const [base] = useState(projeto);
  const revisao = useMemo(() => revisarRoteiro(projeto, lote, ajustes), [projeto, lote, ajustes]);
  const { capitulos, linhas, vinculos, fontes, erros, avisos, alteracoes, conflitos } = revisao;
  const etapas = capitulos.flatMap(c => c.etapas);
  const termo = normalizar(busca.trim());
  const visiveis = capitulos.filter(c => [c, ...c.etapas].some(linha =>
    (!termo || normalizar(escreverJson(linha.entrada)).includes(termo)) &&
    (filtro === 'todos' || filtro === 'erros' && linha.erros.length ||
      filtro === 'novos' && !linha.anterior || filtro === 'alterados' && linha.anterior && linha.alterada)));
  const ficha = fichaDe(projeto.rascunho);
  const opcoes = [...itens(ficha.expansoes), ...itens(ficha.listas), ...itens(ficha.listas).flatMap(l => itens(l.itens))];
  const mudar = (parcial: Partial<AjustesRoteiro>) => {
    definir(atual => ({ ...atual, ...parcial }));
    avisar('');
  };
  const props = { ajustes, mudar };
  const desatualizado = base !== projeto;
  function aplicar() {
    if (desatualizado) return;
    try {
      alterar(aplicarRoteiro(projeto, lote, ajustes));
      fechar();
    } catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  return <div className="lote-roteiro">
    <strong>{texto(lote.jogo.titulo)} · {texto(lote.jogo.id)}</strong>
    <small>{capitulos.length} capítulos · {capitulos.filter(c => !c.anterior).length} novos · {capitulos.filter(c => c.anterior).length} existentes
      {' · '}{contarEtapas(lote)} etapas · {etapas.filter(e => !e.anterior).length} novas
      {' · '}{linhas.filter(l => l.anterior && l.alterada).length} atualizações propostas</small>
    <div className="campos-lote">
      <label>Modo<select value={ajustes.atualizacoes ? 'todos' : 'novos'} onChange={e => mudar({ atualizacoes: e.currentTarget.value === 'todos' })}>
        <option value="novos">Apenas registros novos</option>
        <option value="todos">Incluir atualizações e vínculos</option>
      </select></label>
      {capitulos.some(c => !c.anterior) && <Posicao {...props} lista={capitulosDe(projeto)} id="capitulos" />}
    </div>
    <small>Desmarcar um capítulo desmarca suas etapas. Revise também os vínculos que apontam para registros excluídos da seleção.</small>
    <div className="campos-lote">
      <input type="search" aria-label="Pesquisar capítulos e etapas" placeholder="Pesquisar capítulos e etapas"
        value={busca} onChange={e => buscar(e.currentTarget.value)} />
      <select aria-label="Filtrar capítulos" value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
        <option value="todos">Todos os capítulos</option>
        <option value="erros">Com conflitos</option>
        <option value="novos">Com registros novos</option>
        <option value="alterados">Com atualizações</option>
      </select>
    </div>
    <div className="propostas-lote">
      <Pagina key={termo + filtro} lista={visiveis} render={c =>
        <Proposta key={c.chave} linha={c} {...props}>
          <Registro linha={c} etapa={false} {...props} />
          {c.etapas.some(e => !e.anterior) && <Posicao {...props} lista={itens(c.anterior?.passos)} id={c.chave} />}
          {c.etapas.length > 0 && <details onToggle={e => {
            const aberto = e.currentTarget.open;
            abrir(atual => {
              const novo = new Set(atual);
              if (aberto) novo.add(c.chave);
              else novo.delete(c.chave);
              return novo;
            });
          }}>
            <summary>{c.etapas.length} etapas · {c.etapas.filter(e => e.erros.length).length} com conflitos</summary>
            {abertos.has(c.chave) && <Pagina lista={c.etapas} render={etapa =>
              <Proposta key={etapa.chave} linha={etapa} {...props} bloqueada={!c.selecionada || !!etapa.anterior && !ajustes.atualizacoes}>
                <Registro linha={etapa} etapa {...props} />
              </Proposta>} />}
          </details>}
        </Proposta>} />
      {!visiveis.length && <p className="dica">Nenhum capítulo corresponde ao filtro.</p>}
    </div>
    {vinculos.length > 0 && <details>
      <summary>Conquistas e marcadores · {vinculos.length} vínculos · {vinculos.filter(v => v.erros.length).length} com conflitos</summary>
      {!ajustes.atualizacoes && <p className="dica">Inclua atualizações para associar registros existentes.</p>}
      <Pagina lista={vinculos} render={linha => <Associacao key={linha.chave} linha={linha} {...props} />} />
    </details>}
    <details>
      <summary>IDs disponíveis no projeto</summary>
      <Pagina lista={[...opcoes, ...itens(ficha.conquistas), ...itens(mapaDe(projeto).regioes).flatMap(r => [r, ...itens(r.marcadores)])]}
        render={v => <p key={texto(v.id ?? v.identificador) + nome(v)}>{texto(v.id ?? v.identificador)} · {nome(v) || texto(v.texto)}</p>} />
    </details>
    {lote.fontes.length > 0 && <details>
      <summary>Fontes · {fontes.length} novas de {lote.fontes.length}</summary>
      <label className="check"><input type="checkbox" checked={ajustes.fontes} disabled={!fontes.length}
        onChange={e => mudar({ fontes: e.currentTarget.checked })} />Incorporar novas fontes ao grupo Roteiro</label>
      <small>Confira os créditos e a autorização de uso das mídias.</small>
      <Pagina lista={lote.fontes} render={(f) => <p key={lote.fontes.indexOf(f)}>{nome(f)} · {texto(f.endereco)} {texto(f.provedor)}</p>} />
    </details>}
    {avisos.map((v, i) => <small key={i}>{v}</small>)}
    {erros.map((v, i) => <p className="texto-erro" key={i}>{v}</p>)}
    {desatualizado && <p className="texto-erro">O projeto mudou. Volte e analise o JSON novamente.</p>}
    {erro && <p className="texto-erro" role="alert">{erro}</p>}
    <div className="linha-acao">
      <small>{alteracoes} alterações · {conflitos} conflitos na seleção · {linhas.filter(l => l.erros.length).length} registros com problemas</small>
      <button className="botao" onClick={voltar}>Voltar ao JSON</button>
      <button className="botao principal" disabled={desatualizado || !alteracoes || !!conflitos || !!erros.length}
        onClick={aplicar}>Confirmar importação</button>
    </div>
  </div>;
}

export default function ImportarRoteiro(props: Props) {
  const [conteudo, definir] = useState('');
  const [lote, revisar] = useState<LoteRoteiro>();
  const [ocupado, ocupar] = useState(false);
  const [erro, avisar] = useState('');
  function analisar(json: string) {
    avisar('');
    definir(json);
    try { revisar(lerRoteiro(json)); }
    catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  async function abrir() {
    ocupar(true);
    try {
      const arquivo = await selecionarArquivo();
      if (arquivo) analisar(arquivo.texto);
    } catch (erro) { avisar(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <Dialogo titulo="Importar roteiro" fechar={props.fechar}>
    {lote ? <Revisar {...props} lote={lote} voltar={() => revisar(undefined)} /> :
      <div className="formulario-dialogo">
        <button className="botao" disabled={!emDesktop || ocupado} onClick={abrir}>Selecionar arquivo JSON</button>
        <label>Ou cole o JSON do roteiro
          <textarea rows={10} disabled={ocupado} value={conteudo} onChange={e => definir(e.currentTarget.value)} />
        </label>
        {erro && <p className="texto-erro" role="alert">{erro}</p>}
        <button className="botao principal" disabled={ocupado || !conteudo.trim()} onClick={() => analisar(conteudo)}>Analisar JSON</button>
      </div>}
    <div className="acoes-dialogo"><button className="botao" onClick={props.fechar}>Fechar</button></div>
  </Dialogo>;
}
