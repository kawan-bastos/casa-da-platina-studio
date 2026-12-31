import { useMemo, useState } from 'react';
import { aplica, chaves, fichaDe, graus, itens, nome, plataformas, texto, type Campos } from '../editorial/editores.ts';
import { exportarLote, lerLote, type Lote } from '../editorial/intercambio-conquistas.ts';
import { jsonEquivalente, type Json, type ObjetoJson } from '../editorial/json.ts';
import { aplicarLote, revisarEdicao, revisarLote, type Ajustes, type Proposta } from '../editorial/lote-conquistas.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { ehChaveDaConquistaSteam } from '../validacao-do-guia-online.ts';
import { emDesktop, exportarConquistas, selecionarArquivo } from '../nativo/arquivos.ts';
import { Dialogo } from './dialogo.tsx';
import { Opcoes } from './propriedades.tsx';

type Props = {
  projeto: ProjetoDeGuia;
  fechar: () => void;
  alterar: (projeto: ProjetoDeGuia) => void;
};

const rotulos: Record<string, string> = {
  titulo: 'Título', descricao: 'Descrição', grau: 'Grau', gamerscore: 'Gamerscore', oculta: 'Oculta',
  icone: 'Ícone', expansao: 'Expansão', edicoes: 'Edições',
};

function exibir(valor: Json | undefined, campo: string) {
  if (valor === undefined) {
    if (campo === 'expansao') return 'Jogo base';
    if (campo === 'edicoes') return 'Todas, inclusive futuras';
    return 'Ausente';
  }
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  return Array.isArray(valor) ? valor.join(', ') : String(valor);
}

function Comparacao({ linha, edicoes }: { linha: Proposta; edicoes: ObjetoJson[] }) {
  const { anterior, meta, steam, appIds } = linha;
  const diferencas = Object.entries(rotulos).filter(([campo]) => !anterior || !jsonEquivalente(anterior[campo], meta[campo]));
  return <div className="comparacao-lote" data-atual={!!anterior}>
    <strong>Campo</strong>{anterior && <strong>Atual</strong>}<strong>Proposta</strong>
    {diferencas.map(([campo, rotulo]) => <div key={campo}>
      <span>{rotulo}</span>{anterior && <span>{exibir(anterior[campo], campo)}</span>}
      <span>{exibir(meta[campo], campo)}</span>
    </div>)}
    {edicoes.filter(e => e.plataforma === 'steam' && (aplica(meta, e) || Object.hasOwn(steam, texto(e.id)))).map(e => {
      const id = texto(e.id);
      const atual = chaves(e)[texto(meta.id)];
      return <div key={id}><span>Steam · {id}</span>
        {anterior && <span>{exibir(atual, '')}</span>}
        <span>{exibir(steam[id] ?? atual, '')}</span>
      </div>;
    })}
    {Object.entries(appIds).map(([id, appId]) => <div key={'app-' + id}>
      <span>AppID · {id}</span>{anterior && <span>Ausente</span>}<span>{String(appId)}</span>
    </div>)}
  </div>;
}

function Resumo({ linhas, edicoes }: { linhas: Proposta[]; edicoes: ObjetoJson[] }) {
  const metas = linhas.map(l => l.meta);
  const ocultas = metas.filter(m => m.oculta === true).length;
  const total = metas.reduce((soma, m) => soma + (typeof m.gamerscore === 'number' ? m.gamerscore : 0), 0);
  const steam = edicoes.filter(e => e.plataforma === 'steam');
  let chavesPresentes = 0;
  let esperadas = 0;
  for (const l of linhas) {
    for (const e of steam.filter(e => aplica(l.meta, e))) {
      esperadas++;
      if (ehChaveDaConquistaSteam(l.steam[texto(e.id)] ?? chaves(e)[texto(l.meta.id)])) chavesPresentes++;
    }
  }
  return <details>
    <summary>Distribuição do lote</summary>
    <p>{Object.entries(plataformas).map(([id, nome]) =>
      nome + ' · ' + metas.filter(m => edicoes.some(e => e.plataforma === id && aplica(m, e))).length).join('  /  ')}</p>
    <p>{graus.map(g => g + ' · ' + metas.filter(m => m.grau === g).length).join('  /  ')} · {total} G</p>
    <p>{ocultas} ocultas · {metas.length - ocultas} visíveis · {chavesPresentes}/{esperadas} chaves Steam</p>
    <small>Totais das propostas, incluindo registros com pendências. Cada conquista conta uma vez por plataforma.</small>
  </details>;
}

function Associacoes({ ficha, campos, mudar }: { ficha: ObjetoJson; campos: Campos; mudar: (campos: Campos) => void }) {
  const edicoes = itens(ficha.edicoes);
  const escolhidas = Array.isArray(campos.edicoes) ? campos.edicoes : [];
  return <div className="campos-lote">
    <label>Edições<select value={!Object.hasOwn(campos, 'edicoes') ? '' : campos.edicoes ? 'lista' : '*'}
      onChange={e => {
        const valor = e.currentTarget.value;
        const nova = { ...campos };
        if (valor === '') delete nova.edicoes;
        else nova.edicoes = valor === '*' ? undefined : [];
        mudar(nova);
      }}>
      <option value="">Manter cobertura</option><option value="*">Todas, inclusive futuras</option>
      <option value="lista">Escolher edições</option>
    </select></label>
    <label>Expansão<select value={!Object.hasOwn(campos, 'expansao') ? '' : texto(campos.expansao) || '*'}
      onChange={e => {
        const valor = e.currentTarget.value;
        const nova = { ...campos, expansao: valor === '*' ? undefined : valor };
        if (!valor) delete nova.expansao;
        mudar(nova);
      }}>
      <option value="">Manter associação</option><option value="*">Jogo base</option>
      <Opcoes registros={itens(ficha.expansoes)} />
    </select></label>
    {Array.isArray(campos.edicoes) && <div className="edicoes-lote">
      {edicoes.map(e => <label className="check" key={texto(e.id)}>
        <input type="checkbox" checked={escolhidas.includes(e.id)} onChange={evento =>
          mudar({ ...campos, edicoes: evento.currentTarget.checked ? [...escolhidas, e.id] : escolhidas.filter(id => id !== e.id) })} />
        {nome(e)} · {texto(e.plataforma)} · {texto(e.id)}
      </label>)}
    </div>}
  </div>;
}

function Lista({ linhas, ficha, marcadas, marcar, detalhes }: {
  linhas: Proposta[];
  ficha: ObjetoJson;
  marcadas?: Set<number>;
  marcar?: (indice: number) => void;
  detalhes?: (linha: Proposta) => React.ReactNode;
}) {
  const [pagina, paginar] = useState(0);
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('');
  const visiveis = linhas.filter(l => (nome(l.meta) + ' ' + texto(l.meta.id)).toLowerCase().includes(busca.toLowerCase()) &&
    (!filtro || (filtro === 'erros' ? l.erros.length : filtro === 'avisos' ? l.avisos.length : filtro === 'novas' ? !l.anterior : l.anterior)));
  const inicio = Math.min(pagina, Math.max(0, Math.ceil(visiveis.length / 40) - 1)) * 40;
  const edicoes = itens(ficha.edicoes);
  return <>
    <div className="linha-acao">
      <input type="search" placeholder="Buscar título ou ID" aria-label="Buscar propostas" value={busca}
        onChange={e => { buscar(e.currentTarget.value); paginar(0); }} />
      <select aria-label="Filtrar propostas" value={filtro} onChange={e => { filtrar(e.currentTarget.value); paginar(0); }}>
        <option value="">Todas</option><option value="erros">Com erros</option><option value="avisos">Pendências</option>
        {marcadas && <><option value="novas">Novas</option><option value="existentes">Existentes</option></>}
      </select>
    </div>
    <div className="propostas-lote">
      {visiveis.slice(inicio, inicio + 40).map(l => <div className="proposta-lote" key={l.indice}>
        {marcadas && <input type="checkbox" aria-label={'Selecionar ' + nome(l.meta)} checked={marcadas.has(l.indice)}
          onChange={() => marcar?.(l.indice)} />}
        <details>
          <summary>{l.indice + 1}. <strong>{nome(l.meta) || 'Sem título'}</strong> · {texto(l.meta.id)} · {
            l.erros.length ? 'Com erros' : !l.anterior ? 'Nova' : l.alterada ? 'Atualização' : 'Duplicada'}
            {l.avisos.length > 0 && ' · ' + l.avisos.length + ' avisos'}
          </summary>
          <Comparacao linha={l} edicoes={edicoes} />
          {l.avisos.map((aviso, i) => <p className="dica" key={i}>{aviso}</p>)}
          {detalhes?.(l)}
        </details>
        {l.erros.length > 0 && <small className="texto-erro">{l.erros.join(' ')}</small>}
      </div>)}
      {!visiveis.length && <p className="dica">Nenhuma proposta encontrada.</p>}
    </div>
    {visiveis.length > 40 && <div className="linha-acao">
      <small>{inicio + 1}–{Math.min(inicio + 40, visiveis.length)} de {visiveis.length}</small>
      <button className="botao" disabled={!inicio} onClick={() => paginar(inicio / 40 - 1)}>Anteriores</button>
      <button className="botao" disabled={inicio + 40 >= visiveis.length} onClick={() => paginar(inicio / 40 + 1)}>Próximas</button>
    </div>}
  </>;
}

function Revisar({ projeto, lote, alterar, voltar }: Props & { lote: Lote; voltar: () => void }) {
  const ficha = fichaDe(projeto.rascunho);
  const edicoes = itens(ficha.edicoes);
  const [ajustes, ajustar] = useState<Ajustes>({ mapa: new Map(), campos: new Map(), aceitarId: new Set() });
  const { linhas, erros, avisos, fontes } = useMemo(() => revisarLote(projeto, lote, ajustes), [projeto, lote, ajustes]);
  const [marcadas, marcar] = useState(() => new Set(linhas.filter(l => !l.anterior && !l.erros.length).map(l => l.indice)));
  const [incluirFontes, setFontes] = useState(false);
  const [erro, setErro] = useState('');
  const [campos, setCampos] = useState<Campos>({});
  const escolhidas = linhas.filter(l => marcadas.has(l.indice));
  const atualizacoes = escolhidas.filter(l => l.anterior && l.alterada).length;
  const novas = linhas.filter(l => !l.anterior).length;
  const duplicadas = linhas.filter(l => l.anterior && !l.alterada).length;
  const invalidas = linhas.filter(l => l.erros.length).length;
  const podeAplicar = !erros.length && escolhidas.length > 0 && escolhidas.every(l => !l.erros.length && l.alterada);

  function associar(indices: number[], valores: Campos) {
    const mapa = new Map(ajustes.campos);
    for (const i of indices) mapa.set(i, valores);
    ajustar({ ...ajustes, campos: mapa });
  }
  function confirmar() {
    try { alterar(aplicarLote(projeto, escolhidas, incluirFontes ? fontes : [])); }
    catch (erro) { setErro(mensagemDeErro(erro)); }
  }
  return <>
    <strong>{[texto(lote.jogo.titulo), texto(lote.jogo.id)].filter(Boolean).join(' · ')}</strong>
    <p>{linhas.length} encontradas · {novas} novas · {duplicadas} duplicadas · {linhas.length - novas - duplicadas} atualizações · {invalidas} com erros</p>
    <Resumo linhas={linhas} edicoes={edicoes} />
    {lote.edicoes.length > 0 && <details open={erros.length > 0}>
      <summary>Correspondência de edições ({lote.edicoes.length})</summary>
      <div className="campos-lote">
        {lote.edicoes.map(e => {
          const id = texto(e.id);
          return <label key={id}>{id} · {texto(e.plataforma)} {e.appId && '· AppID ' + e.appId}
            <select value={ajustes.mapa.get(id) ?? (edicoes.some(d => d.id === id) ? id : '')} onChange={evento => {
              const mapa = new Map(ajustes.mapa);
              mapa.set(id, evento.currentTarget.value);
              ajustar({ ...ajustes, mapa, aceitarId: new Set() });
            }}>
              <option value="">Selecione a edição</option>
              {edicoes.map(destino => <option key={texto(destino.id)} value={texto(destino.id)}>{nome(destino)} · {texto(destino.plataforma)} · {texto(destino.id)}</option>)}
            </select>
          </label>;
        })}
      </div>
    </details>}
    {erros.map((e, i) => <p key={i} className="texto-erro">{e}</p>)}
    {avisos.map((a, i) => <p key={i} className="dica">{a}</p>)}
    {fontes.length > 0 && <details>
      <summary>Fontes do lote ({fontes.length})</summary>
      {fontes.map((f, i) => <p key={i}>{texto(f.titulo)} · {texto(f.endereco)} · {texto(f.provedor)}</p>)}
      <label className="check"><input type="checkbox" checked={incluirFontes} onChange={e => setFontes(e.currentTarget.checked)} />
        Adicionar ao grupo Conquistas da ficha</label>
    </details>}
    <div className="acoes-lista">
      <button className="botao" onClick={() => marcar(new Set(linhas.filter(l => !l.anterior && !l.erros.length).map(l => l.indice)))}>Só novas</button>
      <button className="botao" onClick={() => marcar(new Set(linhas.filter(l => l.alterada && !l.erros.length).map(l => l.indice)))}>Incluir atualizações</button>
      <button className="botao" onClick={() => marcar(new Set())}>Limpar seleção</button>
    </div>
    {atualizacoes > 0 && <p className="dica">A confirmação substitui os campos indicados nas {atualizacoes} atualizações. Abra cada proposta para comparar os valores.</p>}
    {marcadas.size > 0 && <details>
      <summary>Associar edições ou expansão às {marcadas.size} selecionadas</summary>
      <Associacoes ficha={ficha} campos={campos} mudar={setCampos} />
      <button className="botao" disabled={!Object.keys(campos).length} onClick={() => {
        const mapa = new Map(ajustes.campos);
        for (const i of marcadas) mapa.set(i, { ...mapa.get(i), ...campos });
        ajustar({ ...ajustes, campos: mapa });
        setCampos({});
      }}>Atualizar propostas</button>
    </details>}
    <Lista linhas={linhas} ficha={ficha} marcadas={marcadas} marcar={i => {
      const nova = new Set(marcadas);
      if (nova.has(i)) nova.delete(i);
      else nova.add(i);
      marcar(nova);
    }} detalhes={l => {
      const id = lote.linhas[l.indice].dados.id;
      return <>
        {l.anterior && id && id !== l.meta.id && <label className="check">
          <input type="checkbox" checked={ajustes.aceitarId.has(l.indice)} onChange={e => {
            const aceitarId = new Set(ajustes.aceitarId);
            if (e.currentTarget.checked) aceitarId.add(l.indice);
            else aceitarId.delete(l.indice);
            ajustar({ ...ajustes, aceitarId });
          }} />Usar o ID do projeto {texto(l.meta.id)} em vez de {texto(id)}
        </label>}
        <Associacoes ficha={ficha} campos={ajustes.campos.get(l.indice) ?? {}} mudar={c => associar([l.indice], c)} />
      </>;
    }} />
    {erro && <p className="texto-erro" role="alert">{erro}</p>}
    <div className="acoes-dialogo">
      <button className="botao" onClick={voltar}>Voltar</button>
      <button className="botao principal" disabled={!podeAplicar} onClick={confirmar}>
        Confirmar {escolhidas.length - atualizacoes} novas e {atualizacoes} atualizações
      </button>
    </div>
    {!podeAplicar && <small>Selecione propostas com alterações e resolva os erros do arquivo e da seleção.</small>}
  </>;
}

function Importar(props: Props) {
  const [conteudo, escrever] = useState('');
  const [lote, setLote] = useState<Lote>();
  const [erro, setErro] = useState('');
  const [ocupado, ocupar] = useState(false);
  function ler(valor: string, csv = false) {
    try {
      setLote(lerLote(valor, csv));
      setErro('');
    } catch (erro) { setErro(mensagemDeErro(erro)); }
  }
  async function abrir() {
    ocupar(true);
    try {
      const arquivo = await selecionarArquivo(true);
      if (arquivo) ler(arquivo.texto, arquivo.nome.toLowerCase().endsWith('.csv'));
    } catch (erro) { setErro(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <Dialogo titulo="Importar conquistas" fechar={props.fechar}>
    <div className="lote-conquistas">
      {lote ? <Revisar {...props} lote={lote} voltar={() => setLote(undefined)} /> : <>
        <button className="botao" disabled={!emDesktop || ocupado} onClick={abrir}>Selecionar arquivo JSON ou CSV</button>
        <label>Ou cole o JSON<textarea rows={10} value={conteudo} spellCheck={false} onChange={e => escrever(e.currentTarget.value)} /></label>
        {erro && <p role="alert" className="texto-erro">{erro}</p>}
        <button className="botao principal" disabled={ocupado || !conteudo.trim()} onClick={() => ler(conteudo)}>Revisar JSON</button>
      </>}
      <button className="botao" onClick={props.fechar}>Cancelar</button>
    </div>
  </Dialogo>;
}

function Exportar({ projeto, fechar, selecionadas, visiveis }: Omit<Props, 'alterar'> & {
  selecionadas: ObjetoJson[];
  visiveis: ObjetoJson[];
}) {
  const ficha = fichaDe(projeto.rascunho);
  const todas = itens(ficha.conquistas);
  const [escopo, escolher] = useState('todas');
  const [id, definir] = useState('');
  const [mensagem, informar] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, ocupar] = useState(false);
  const edicao = itens(ficha.edicoes).find(e => e.id === id);
  const metas = escopo === 'todas' ? todas : escopo === 'selecionadas' ? selecionadas : escopo === 'visiveis' ? visiveis :
    escopo === 'edicao' ? todas.filter(m => edicao && aplica(m, edicao)) : todas.filter(m => m.expansao === id);
  async function exportar(formato: 'json' | 'csv' | 'copiar') {
    ocupar(true);
    informar('');
    setErro('');
    try {
      const csv = formato === 'csv';
      const conteudo = exportarLote(projeto, metas, csv);
      if (formato === 'copiar') {
        await navigator.clipboard.writeText(conteudo);
        informar('JSON copiado.');
      } else {
        const caminho = await exportarConquistas(conteudo, csv);
        if (caminho) informar('Arquivo salvo em ' + caminho);
      }
    } catch (erro) { setErro(mensagemDeErro(erro)); }
    finally { ocupar(false); }
  }
  return <Dialogo titulo="Exportar conquistas" fechar={fechar}>
    <div className="formulario-dialogo">
      <label>Conquistas<select value={escopo} onChange={e => { escolher(e.currentTarget.value); definir(''); }}>
        <option value="todas">Todas do projeto</option>
        <option value="selecionadas" disabled={!selecionadas.length}>Selecionadas</option>
        <option value="visiveis">Resultados dos filtros ativos</option>
        <option value="edicao">Por edição</option><option value="expansao">Por expansão</option>
      </select></label>
      {['edicao', 'expansao'].includes(escopo) && <label>{escopo === 'edicao' ? 'Edição' : 'Expansão'}
        <select value={id} onChange={e => definir(e.currentTarget.value)}>
          <option value="">Selecione</option><Opcoes registros={itens(ficha[escopo === 'edicao' ? 'edicoes' : 'expansoes'])} />
        </select>
      </label>}
      <p>{metas.length} conquistas · Fontes do grupo Conquistas</p>
      <small>O intercâmbio inclui URLs de ícones. Para imagens locais, use uma URL aceita pela biblioteca antes de exportar.</small>
      {erro && <p role="alert" className="texto-erro">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      <div className="acoes-lista">
        <button className="botao" disabled={!metas.length || ocupado || !emDesktop} onClick={() => exportar('json')}>Salvar JSON</button>
        <button className="botao" disabled={!metas.length || ocupado || !emDesktop} onClick={() => exportar('csv')}>Salvar CSV</button>
        <button className="botao" disabled={!metas.length || ocupado} onClick={() => exportar('copiar')}>Copiar JSON</button>
        <button className="botao" onClick={fechar}>Fechar</button>
      </div>
    </div>
  </Dialogo>;
}

function EditarLote({ projeto, fechar, alterar, selecionadas }: Props & { selecionadas: ObjetoJson[] }) {
  const ficha = fichaDe(projeto.rascunho);
  const [campos, setCampos] = useState<Campos>({});
  const [erro, setErro] = useState('');
  const linhas = useMemo(() => revisarEdicao(projeto, selecionadas, campos), [projeto, selecionadas, campos]);
  const afetadas = linhas.filter(l => l.alterada);
  const invalidas = linhas.filter(l => l.erros.length);
  function mudar(campo: string, valor: string) {
    const nova = { ...campos };
    if (!valor) delete nova[campo];
    else if (valor === '*') nova[campo] = undefined;
    else nova[campo] = campo === 'gamerscore' ? Number(valor) : campo === 'oculta' ? valor === 'true' : valor;
    setCampos(nova);
  }
  return <Dialogo titulo="Editar conquistas em massa" fechar={fechar}>
    <div className="lote-conquistas">
      <Associacoes ficha={ficha} campos={campos} mudar={setCampos} />
      <div className="campos-lote">
        <label>Visibilidade<select onChange={e => mudar('oculta', e.currentTarget.value)}>
          <option value="">Manter</option><option value="true">Oculta</option><option value="false">Visível</option>
        </select></label>
        <label>Grau PlayStation<select onChange={e => mudar('grau', e.currentTarget.value)}>
          <option value="">Manter</option><option value="*">Remover grau</option>{graus.map(g => <option key={g}>{g}</option>)}
        </select></label>
        <label>Gamerscore Xbox<input type="number" min="1" step="1" placeholder="Manter" onChange={e => mudar('gamerscore', e.currentTarget.value)} /></label>
      </div>
      <p>{linhas.length} selecionadas · {afetadas.length} alteradas · {invalidas.length} com erros</p>
      <Lista linhas={linhas} ficha={ficha} />
      {erro && <p role="alert" className="texto-erro">{erro}</p>}
      <div className="acoes-dialogo">
        <button className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal" disabled={!afetadas.length || !!invalidas.length} onClick={() => {
          try { alterar(aplicarLote(projeto, afetadas)); }
          catch (erro) { setErro(mensagemDeErro(erro)); }
        }}>Aplicar a {afetadas.length} conquistas</button>
      </div>
    </div>
  </Dialogo>;
}

export default function LoteConquistas(props: Props & {
  modo: 'importar' | 'exportar' | 'editar';
  selecionadas: ObjetoJson[];
  visiveis: ObjetoJson[];
}) {
  if (props.modo === 'importar') return <Importar {...props} />;
  if (props.modo === 'exportar') return <Exportar {...props} />;
  return <EditarLote {...props} />;
}
