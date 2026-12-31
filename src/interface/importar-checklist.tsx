import { useDeferredValue, useMemo, useState } from 'react';
import { fichaDe, ids, itens, nome, texto } from '../editorial/editores.ts';
import { destinos, lerChecklist, type LoteChecklist } from '../editorial/intercambio-checklist.ts';
import type { Json, ObjetoJson } from '../editorial/json.ts';
import {
  aplicarChecklist, revisarChecklist, type AjustesChecklist, type Associacao, type Linha,
} from '../editorial/lote-checklist.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { ImportarJson, Pagina } from './intercambio.tsx';

type Props = { projeto: ProjetoDeGuia; alterar: (p: ProjetoDeGuia) => void; fechar: () => void };
type Revisao = { ajustes: AjustesChecklist; mudar: (a: Partial<AjustesChecklist>) => void };

function marcar(conjunto: Set<string>, chave: string, ativo: boolean) {
  const novo = new Set(conjunto);
  if (ativo) novo.add(chave);
  else novo.delete(chave);
  return novo;
}

function Selecao({ linha, ajustes, mudar, bloqueada }: Revisao & { linha: Linha | Associacao; bloqueada?: boolean }) {
  return <input type="checkbox" aria-label={'Incluir ' + ('entrada' in linha ? texto(linha.entrada.id) : linha.tipo)}
    checked={linha.selecionada} disabled={bloqueada}
    onChange={e => mudar({ ignorados: marcar(ajustes.ignorados, linha.chave, !e.currentTarget.checked) })} />;
}

function Posicao({ registros, id, ajustes, mudar }: Revisao & { registros: ObjetoJson[]; id: string }) {
  if (!registros.length) return null;
  return <label>{id === 'listas' ? 'Inserir novas listas' : 'Inserir novos itens'}
    <select value={ajustes.posicoes.get(id) ?? registros.length} onChange={e =>
      mudar({ posicoes: new Map(ajustes.posicoes).set(id, Number(e.currentTarget.value)) })}>
      <option value={registros.length}>Ao final</option>
      {registros.map((r, i) => <option key={i} value={i}>Antes de {i + 1}. {texto(r.texto) || nome(r)} · {texto(r.id)}</option>)}
    </select>
  </label>;
}

function valor(campo: string, v: Json | undefined) {
  if (campo === 'edicoes' && (v === undefined || v === 'todas')) return 'Todas, inclusive futuras';
  if (v === undefined) return 'Ausente';
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  return Array.isArray(v) ? v.join(', ') : texto(v);
}

function Cobertura({ linha, edicoes, ajustes, mudar }: Revisao & { linha: Linha; edicoes: ObjetoJson[] }) {
  const atual = ajustes.edicoes.get(linha.chave) ?? linha.entrada.edicoes ??
    (linha.anterior ? linha.anterior.edicoes ?? 'todas' : undefined);
  const selecionadas = ids(atual);
  function alterar(cobertura: string[] | 'todas') {
    mudar({ edicoes: new Map(ajustes.edicoes).set(linha.chave, cobertura) });
  }
  return <details>
    <summary>Editar cobertura · {atual === undefined ? 'Escolha as edições' : valor('edicoes', atual)}</summary>
    <div className="edicoes-lote">
      <label className="check"><input type="checkbox" checked={atual === 'todas'}
        onChange={e => alterar(e.currentTarget.checked ? 'todas' : [])} />Todas, inclusive futuras</label>
      {edicoes.map(e => {
        const id = texto(e.id);
        return <label className="check" key={id}><input type="checkbox" checked={selecionadas.includes(id)}
          onChange={ev => alterar(ev.currentTarget.checked ? [...selecionadas, id] : selecionadas.filter(v => v !== id))} />
          {nome(e)} · {id}</label>;
      })}
      {selecionadas.filter(id => !edicoes.some(e => e.id === id)).map(id =>
        <button className="botao" key={id} onClick={() => alterar(selecionadas.filter(v => v !== id))}>Retirar {id}</button>)}
    </div>
  </details>;
}

function Registro({ linha, ajustes, mudar, bloqueada, edicoes }: Revisao & {
  linha: Linha; bloqueada?: boolean; edicoes?: ObjetoJson[];
}) {
  const { anterior, entrada, chave, erros, semelhantes } = linha;
  const { diferencas } = linha;
  const proposta = { ...anterior, ...entrada };
  if (ajustes.edicoes.has(chave)) proposta.edicoes = ajustes.edicoes.get(chave)!;
  if (proposta.edicoes === 'todas') delete proposta.edicoes;
  const confirmar = anterior ? 'Confirmo a identidade do registro' : 'Confirmo que é um registro distinto';
  const resumo = texto(entrada.titulo ?? entrada.texto) || (anterior && nome(anterior));
  return <div className="proposta-lote">
    <Selecao {...{ linha, ajustes, mudar, bloqueada }} />
    <details>
      <summary>{resumo} · {texto(entrada.id)} · {anterior ? diferencas.length ? 'Atualização' : 'Já cadastrado' : 'Novo'}
        {linha.posicao && ' · Posição atual ' + linha.posicao}
        {linha.foraDeOrdem && ' · Ordem diferente'}
        {!!erros.length && <span className="texto-erro"> · {erros.length} pendências</span>}
      </summary>
      <div className="comparacao-lote" data-atual={!!anterior}>
        <strong>Campo</strong>{anterior && <strong>Atual</strong>}<strong>Proposta</strong>
        {diferencas.map(c => <div key={c}>
          <span>{c}</span>{anterior && <span>{valor(c, anterior[c])}</span>}
          <span>{c === 'edicoes' && !anterior && entrada.edicoes === undefined && !ajustes.edicoes.has(chave)
            ? 'A definir' : valor(c, proposta[c])}</span>
        </div>)}
      </div>
      {edicoes && (anterior && !ajustes.atualizacoes ?
        <small>Manter cobertura atual · {valor('edicoes', anterior.edicoes)}</small> :
        <Cobertura {...{ linha, edicoes, ajustes, mudar }} />)}
      {semelhantes.length > 0 && <small>Mesmo título ou texto · {semelhantes.join(', ')}</small>}
      {(semelhantes.length > 0 || anterior && !edicoes) && diferencas.length > 0 && <label className="check">
        <input type="checkbox" checked={ajustes.confirmados.has(chave)} onChange={e =>
          mudar({ confirmados: marcar(ajustes.confirmados, chave, e.currentTarget.checked) })} />{confirmar}
      </label>}
      {erros.map((erro, i) => <p className="texto-erro" key={i}>{erro}</p>)}
    </details>
  </div>;
}

function Referencia({ linha, ajustes, mudar }: Revisao & { linha: Associacao }) {
  const { tipo, chave, dados, anterior, pai, campo, erros, novos } = linha;
  const campos = destinos[tipo].slice(0, -1);
  return <div className="proposta-lote">
    <Selecao {...{ linha, ajustes, mudar }} bloqueada={!ajustes.atualizacoes || !novos.length && !erros.length} />
    <details>
      <summary>{tipo} · {pai && nome(pai) + ' / '}{anterior && nome(anterior)} · {campos.map(c => texto(dados[c])).join(' / ')}
        {' · '}{novos.length} acréscimos{erros.length > 0 && <span className="texto-erro"> · Revisar</span>}
      </summary>
      <p>Arquivo · {ids(dados[campo]).join(', ')}</p>
      <p>Atuais · {ids(anterior?.[campo]).join(', ') || 'Nenhum'}</p>
      <p>Adicionar · {novos.join(', ') || 'Nenhum'}</p>
      {erros.map((erro, i) => <p key={i} className="texto-erro">{erro}</p>)}
      <div className="campos-lote">
        {campos.map(c => <label key={c}>Corrigir {c}
          <input value={texto(dados[c])} onChange={e => mudar({
            destinos: new Map(ajustes.destinos).set(chave, { ...dados, [c]: e.currentTarget.value.trim() }),
          })} />
        </label>)}
      </div>
    </details>
  </div>;
}

function Revisar({ projeto, alterar, fechar, lote, voltar }: Props & { lote: LoteChecklist; voltar: () => void }) {
  const [base] = useState(projeto);
  const [ajustes, definir] = useState<AjustesChecklist>({
    atualizacoes: false, fontes: false, ignorados: new Set(), confirmados: new Set(),
    posicoes: new Map(), edicoes: new Map(), destinos: new Map(),
  });
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('todos');
  const [erro, avisar] = useState('');
  const [abertas, abrir] = useState(new Set<string>());
  const termo = useDeferredValue(normalizar(busca.trim()));
  const ficha = fichaDe(base.rascunho);
  const revisao = useMemo(() => revisarChecklist(base, lote, ajustes), [base, lote, ajustes]);
  const { listas, linhas, vinculos, fontes, conflitos, alteracoes, erros } = revisao;
  const props = { ajustes, mudar: (a: Partial<AjustesChecklist>) => {
    definir({ ...ajustes, ...a });
    avisar('');
  } };
  const novas = listas.filter(l => !l.anterior).length;
  const repetidos = [...linhas, ...vinculos].filter(l => l.erros.some(e => e.includes('repetido'))).length;
  const novos = listas.reduce((total, l) => total + l.itens.filter(v => !v.anterior).length, 0);
  const atualizacoes = linhas.filter(l => l.anterior && l.diferencas.length).length;
  const pendencias = [...linhas, ...vinculos].filter(l => l.erros.length).length;
  const corresponde = (v: Linha) =>
    normalizar([v.entrada.id, v.entrada.titulo, v.entrada.texto].join(' ')).includes(termo) &&
    (filtro === 'todos' || filtro === 'novos' && !v.anterior || filtro === 'erros' && v.erros.length ||
      filtro === 'alterados' && v.anterior && v.diferencas.length);
  const visiveis = listas.filter(l => corresponde(l) || l.itens.some(corresponde));
  function aplicar() {
    try {
      alterar(aplicarChecklist(revisao));
      fechar();
    } catch (erro) { avisar(mensagemDeErro(erro)); }
  }
  return <div className="lote-roteiro">
    <strong>{nome(lote.jogo)} · {texto(lote.jogo.id)}</strong>
    <small>{listas.length} listas · {novas} novas · {listas.length - novas} existentes · {linhas.length - listas.length} itens · {novos} novos</small>
    <small>{atualizacoes} atualizações propostas · {pendencias} registros com pendências · {repetidos} com IDs repetidos · {linhas.filter(v => v.foraDeOrdem).length} diferenças de ordem</small>
    <div className="campos-lote">
      <label>Modo<select value={ajustes.atualizacoes ? 'atualizar' : 'novos'}
        onChange={e => props.mudar({ atualizacoes: e.currentTarget.value === 'atualizar' })}>
        <option value="novos">Somente novos registros</option>
        <option value="atualizar">Incluir atualizações e vínculos</option>
      </select></label>
      {novas > 0 && <Posicao registros={itens(ficha.listas)} id="listas" {...props} />}
    </div>
    <small>Desmarcar uma lista exclui seus itens e vínculos desta importação. Os registros existentes mantêm a posição. Para ignorar uma duplicata, desmarque a ocorrência.</small>
    {repetidos > 0 && <button className="botao" onClick={() => {
      const ignorados = new Set(ajustes.ignorados);
      const vistos = new Set<string>();
      for (const l of listas) {
        if (!l.selecionada) continue;
        for (const v of [l, ...l.itens]) {
          if (!v.selecionada) continue;
          const id = (v === l ? 'lista/' : 'item/') + texto(v.entrada.id);
          if (vistos.has(id)) ignorados.add(v.chave);
          else vistos.add(id);
          if (v === l && ignorados.has(v.chave)) break;
        }
      }
      props.mudar({ ignorados });
    }}>Manter a primeira ocorrência de cada lista ou item</button>}
    <div className="campos-lote">
      <input type="search" aria-label="Pesquisar listas e itens" placeholder="Pesquisar listas e itens"
        value={busca} onChange={e => buscar(e.currentTarget.value)} />
      <select aria-label="Filtrar listas" value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
        <option value="todos">Todas as listas</option>
        <option value="novos">Com novidades</option>
        <option value="erros">Com pendências</option>
        <option value="alterados">Com atualizações</option>
      </select>
    </div>
    <div className="propostas-lote">
      <Pagina key={termo + filtro} lista={visiveis} render={l =>
        <details key={l.chave} open={abertas.has(l.chave)} onToggle={e => {
          const ativo = e.currentTarget.open;
          abrir(atual => marcar(atual, l.chave, ativo));
        }}>
          <summary>{texto(l.entrada.titulo) || (l.anterior && nome(l.anterior))} · {texto(l.entrada.id)} · {l.itens.length} itens
            {!l.selecionada && ' · Ignorada'}
            {(l.erros.length > 0 || l.itens.some(v => v.erros.length)) && <span className="texto-erro"> · Revisar</span>}
          </summary>
          {abertas.has(l.chave) && <>
            <Registro linha={l} edicoes={itens(ficha.edicoes)} {...props} />
            {l.itens.some(v => !v.anterior) && <Posicao registros={itens(l.anterior?.itens)} id={l.chave} {...props} />}
            <Pagina lista={corresponde(l) ? l.itens : l.itens.filter(corresponde)} render={v => <Registro key={v.chave} linha={v} {...props}
              bloqueada={!l.selecionada || !!v.anterior && !ajustes.atualizacoes} />} />
          </>}
        </details>} />
      {!visiveis.length && <p className="dica">Nenhuma lista corresponde ao filtro.</p>}
    </div>
    {vinculos.length > 0 && <details>
      <summary>Vínculos · {vinculos.length} destinos · {vinculos.filter(v => v.erros.length).length} com pendências</summary>
      <small>Inclua atualizações para acrescentar referências. Desmarque os destinos pendentes para associá-los depois.</small>
      <Pagina lista={vinculos} render={v => <Referencia key={v.chave} linha={v} {...props} />} />
    </details>}
    {lote.fontes.length > 0 && <details>
      <summary>Fontes · {fontes.length} novas · {lote.fontes.length - fontes.length} repetidas</summary>
      <label className="check"><input type="checkbox" checked={ajustes.fontes} disabled={!fontes.length}
        onChange={e => props.mudar({ fontes: e.currentTarget.checked })} />Incorporar fontes novas ao grupo Jogo</label>
      <Pagina lista={lote.fontes} render={f => <p key={lote.fontes.indexOf(f)}>{nome(f)} · {texto(f.endereco)} {texto(f.provedor)}</p>} />
    </details>}
    {erros.map((v, i) => <p className="texto-erro" key={i}>{v}</p>)}
    {projeto !== base && <p className="texto-erro">O projeto mudou. Analise o JSON novamente.</p>}
    {erro && <p className="texto-erro" role="alert">{erro}</p>}
    <div className="linha-acao">
      <small>{alteracoes} alterações · {conflitos} conflitos na seleção</small>
      <button className="botao" onClick={voltar}>Voltar ao JSON</button>
      <button className="botao principal" disabled={projeto !== base || !alteracoes || !!conflitos || !!erros.length}
        onClick={aplicar}>Confirmar importação</button>
    </div>
  </div>;
}

export default function ImportarChecklist(props: Props) {
  return <ImportarJson tipo="checklist" ler={lerChecklist} fechar={props.fechar}
    revisarLote={(lote, voltar) => <Revisar {...props} lote={lote} voltar={voltar} />} />;
}
