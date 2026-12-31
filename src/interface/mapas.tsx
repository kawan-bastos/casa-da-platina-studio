import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { atualizarFila, avaliarMarcador, confirmarMarcador, identificarBases, indexarMarcadores } from '../editorial/lote-marcadores.ts';
import type { BaseRaster, RegistroMarcador } from '../editorial/intercambio-marcadores.ts';
import { FilaMarcadores, PainelPendente } from './fila-marcadores.tsx';
import { ImportarMarcadores } from './importar-marcadores.tsx';
import { ExportarMarcadores } from './exportar-marcadores.tsx';
import { alterarCampos, alterarRevisaoDoMapa, itens, objetoOuVazio, texto, type Campos } from '../editorial/editores.ts';
import { incluirUrl } from '../editorial/biblioteca.ts';
import { avancada, alterarMapa, criarMapa, definirImagem, dependencias, editarEstrutura, guardarPonto, idMapa,
  importado, indexarMapa, novoPonto, ordenarMapa, tamanhoRegiao, tituloMapa, type IndiceMapa } from '../editorial/mapas.ts';
import { amostraVisivel, dentro, type Posicao, type Tamanho } from '../editorial/cartografia.ts';
import { chave, normalizar } from '../editorial/roteiro.ts';
import { objeto, type ObjetoJson } from '../editorial/json.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { ehVersao } from '../validacao-do-guia-online.ts';
import { Dialogo, usarConfirmacao } from './dialogo.tsx';
import { Cartografia } from './cartografia.tsx';
import { CampoImagem, ImportarImagem, medirImagem, usarMidias } from './imagem.tsx';
import { VinculosMapa } from './vinculos-mapa.tsx';
import './mapas.css';

type Grupo = 'camadas' | 'regioes';
type Modo = 'navegar' | 'novo' | 'mover' | 'duplicar' | 'pendente';
type Rascunho = { base: ProjetoDeGuia; ponto: ObjetoJson; anterior?: ObjetoJson; pendente?: RegistroMarcador & { fora?: boolean } };

function ImagemDaRegiao({ regiao, definir }: {
  regiao: ObjetoJson; definir: (p: ProjetoDeGuia, ref: string, tamanho?: Tamanho) => Promise<ProjetoDeGuia>;
}) {
  const { indice, projeto, executar, alterar } = usarMidias();
  const [url, digitar] = useState('');
  const [erro, avisar] = useState('');
  const imagens = indice.filter(m => !m.video && !m.invalida);
  const atual = texto(regiao.imagem);
  return <div className="bloco-campos">
    <label data-campo="imagem">Imagem cartográfica
      <select value={atual} onChange={e => {
        const ref = e.currentTarget.value;
        const local = imagens.find(m => m.referencia === ref)?.local;
        executar(async () => definir(projeto, ref, local && await medirImagem(local)));
      }}>
        <option value="">Sem imagem</option>
        {atual && !imagens.some(m => m.referencia === atual) && <option value={atual}>Indisponível · {atual}</option>}
        {imagens.map(m => <option key={m.referencia} value={m.referencia}>{m.nome} · {m.local ? 'Local' : m.referencia}</option>)}
      </select>
    </label>
    <ImportarImagem incluir={(ref, p, tamanho) => definir(p, ref, tamanho)} />
    <small>Até 12 MiB por imagem, 32 MiB no projeto e 40 megapixels.</small>
    <label>URL oficial<input type="url" value={url} onChange={e => digitar(e.currentTarget.value)} /></label>
    <button disabled={!url} onClick={async () => {
      try {
        alterar(await definir(incluirUrl(projeto, url), url));
        digitar('');
        avisar('');
      } catch (falha) { avisar(mensagemDeErro(falha)); }
    }}>Usar URL</button>
    {erro && <small role="alert" className="texto-erro">{erro}</small>}
  </div>;
}

function Estrutura({ grupo, registro, definir, localizar }: {
  grupo: Grupo; registro: ObjetoJson;
  definir: (p: ProjetoDeGuia, ref: string, tamanho?: Tamanho) => Promise<ProjetoDeGuia>;
  localizar: (pt: ObjetoJson) => void;
}) {
  const { projeto, alterar, navegar } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const regiao = grupo === 'regioes';
  const leitura = regiao && avancada(registro);
  const fixo = importado(projeto, grupo, registro);
  const refs = dependencias(projeto, grupo, registro);
  const bruto = objetoOuVazio(projeto.rascunho.mapa?.mapa)[grupo];
  const posicao = Array.isArray(bruto) ? bruto.indexOf(registro) : -1;
  const mudar = (campos: Campos) => alterar(editarEstrutura(projeto, grupo, registro, campos));
  const terreno = objetoOuVazio(registro.terreno);
  return <>
    <h3>{regiao ? 'Região' : 'Camada'}</h3>
    <small>{idMapa(registro)}{fixo && ' · Importada'}</small>
    <label>Título<input data-campo="titulo" readOnly={leitura} value={texto(registro.titulo)}
      onChange={e => mudar({ titulo: e.currentTarget.value })} /></label>
    {regiao ? <>
      <small>{typeof registro.largura === 'number' ? registro.largura : '—'} × {typeof registro.altura === 'number' ? registro.altura : '—'} px · {itens(registro.marcadores).length} marcadores</small>
      {leitura ? <p>Terreno em blocos · Leitura<br />{texto(terreno.fonte)} · Zoom {typeof terreno.zoomMinimo === 'number' ? terreno.zoomMinimo : '—'}–{typeof terreno.zoomMaximo === 'number' ? terreno.zoomMaximo : '—'}</p> :
        fixo ? <small>Imagem e dimensões protegidas · {texto(registro.imagem)}</small> :
        <ImagemDaRegiao regiao={registro} definir={definir} />}
      {!leitura && <button onClick={() => navegar('midias')}>Preparar em Mídias</button>}
    </> : <CampoImagem rotulo="Ícone da camada" referencia={texto(registro.icone)}
      mudar={(ref, p) => editarEstrutura(p, grupo, registro, { icone: ref || undefined })} />}
    <div className="acoes-lista">
      <button disabled={posicao <= 0} onClick={() => alterar(ordenarMapa(projeto, grupo, registro, -1))}>Subir</button>
      <button disabled={!Array.isArray(bruto) || posicao >= bruto.length - 1} onClick={() => alterar(ordenarMapa(projeto, grupo, registro, 1))}>Descer</button>
    </div>
    {refs.length > 0 && <details><summary>Dependências ({refs.length})</summary>
      {refs.map((ref, i) => <p key={i}>{ref}</p>)}
    </details>}
    {regiao && itens(registro.marcadores).length > 0 && <button onClick={() => localizar(itens(registro.marcadores)[0])}>Ver primeiro marcador</button>}
    <button disabled={!!refs.length} onClick={async () => {
      if (await pedirConfirmacao('Excluir ' + tituloMapa(registro) + '?')) alterar(editarEstrutura(projeto, grupo, registro));
    }}>Excluir {regiao ? 'região' : 'camada'}</button>
  </>;
}

function PropriedadesPonto({ indice, regiao, rascunho, alterar, cancelar, confirmar, localizar, ferramenta }: {
  indice: IndiceMapa; regiao: ObjetoJson; rascunho: Rascunho; alterar: (pt: ObjetoJson) => void;
  cancelar: () => void; confirmar: () => void; localizar: (pt: ObjetoJson) => void; ferramenta: (modo: Modo) => void;
}) {
  const { projeto, alterar: salvar, simular, indice: midias } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const { ponto, anterior } = rascunho;
  const leitura = avancada(regiao);
  const mudar = (campos: Campos) => alterar(alterarCampos(ponto, campos));
  const refs = useMemo(() => anterior ? dependencias(projeto, 'marcadores', anterior) : [], [projeto, anterior]);
  const entradas = indice.entradas.get(idMapa(ponto)) ?? [];
  const { problemas } = indice.analisar(regiao, ponto, anterior);
  const tamanho = tamanhoRegiao(regiao);
  const alterado = anterior !== ponto;
  return <>
    <h3>{anterior ? 'Marcador' : 'Novo marcador'}</h3>
    <small>{anterior ? idMapa(ponto) : 'ID gerado ao confirmar'} · {tituloMapa(regiao)}</small>
    {leitura ? <p>Terreno em blocos · Leitura</p> : <>
      {anterior && importado(projeto, 'marcadores', anterior) && <small>Preserve a finalidade do ponto importado.</small>}
      {!anterior && <small>Confira os vínculos e o spoiler antes de confirmar.</small>}
      <div className="acoes-lista">
        <button className="principal" disabled={!alterado} onClick={confirmar}>Confirmar</button>
        <button onClick={cancelar}>Cancelar</button>
      </div>
      {anterior && !alterado && <div className="acoes-lista">
        <button disabled={!tamanho || !texto(regiao.imagem)} onClick={() => ferramenta('mover')}>Reposicionar</button>
        <button disabled={!tamanho || !texto(regiao.imagem) || !indice.porCamada.has(texto(ponto.camada))} onClick={() => ferramenta('duplicar')}>Duplicar</button>
      </div>}
    </>}
    {anterior && !alterado && <button onClick={() => simular(regiao, anterior)}>Conferir na prévia</button>}
    {problemas.filter(v => anterior || v !== 'ID inválido ou repetido').map((v, i) => <small key={i} className="texto-erro">{v}</small>)}
    <label>Título<input data-campo="titulo" readOnly={leitura} value={texto(ponto.titulo)} onChange={e => mudar({ titulo: e.currentTarget.value })} /></label>
    <label>Descrição<textarea data-campo="texto" readOnly={leitura} value={texto(ponto.texto)} onChange={e => mudar({ texto: e.currentTarget.value })} /></label>
    <label>Camada<select data-campo="camada" disabled={leitura} value={texto(ponto.camada)} onChange={e => mudar({ camada: e.currentTarget.value })}>
      {!indice.porCamada.has(texto(ponto.camada)) && <option value={texto(ponto.camada)}>Inválida · {texto(ponto.camada)}</option>}
      {[...indice.porCamada].map(([id, c]) => <option key={id} value={id}>{tituloMapa(c)}</option>)}
    </select></label>
    <div className="linha-campos">
      {(['x', 'y'] as const).map(eixo => <label key={eixo}>{eixo.toUpperCase()}
        <input data-campo={eixo} readOnly={leitura} type="number" step="any" min="0" max={eixo === 'x' ? tamanho?.largura : tamanho?.altura}
          value={typeof ponto[eixo] === 'number' ? ponto[eixo] : ''}
          onChange={e => mudar({ [eixo]: e.currentTarget.value === '' ? null : e.currentTarget.valueAsNumber })} />
      </label>)}
    </div>
    {!leitura && <>
      <label>Ícone do marcador<select value={texto(ponto.icone)}
        onChange={e => mudar({ icone: e.currentTarget.value || undefined })}>
        <option value="">Usar ícone da camada</option>
        {midias.filter(m => !m.video && !m.invalida).map(m => <option key={m.referencia} value={m.referencia}>{m.nome}</option>)}
        {ponto.icone && !midias.some(m => !m.invalida && m.referencia === ponto.icone) &&
          <option value={texto(ponto.icone)}>Ícone indisponível · {texto(ponto.icone)}</option>}
      </select></label>
      <label>Termos de busca<input value={texto(ponto.termos_busca)} onChange={e => mudar({ termos_busca: e.currentTarget.value || undefined })} /></label>
      <label>Zoom de aparição<input type="number" step="any" min="0" max="7" value={typeof ponto.zoomDeAparicao === 'number' ? ponto.zoomDeAparicao : ''}
        onChange={e => mudar({ zoomDeAparicao: e.currentTarget.value === '' ? undefined : e.currentTarget.valueAsNumber })} /></label>
    </>}
    <fieldset className="bloco-campos">
      <VinculosMapa indice={indice} ponto={ponto} mudar={mudar} localizar={localizar} leitura={leitura} />
    </fieldset>
    {entradas.length > 0 && <details><summary>Destinos de origem ({entradas.length})</summary>
      {entradas.map(pt => <button key={chave(pt)} onClick={() => localizar(pt)}>{tituloMapa(pt)}</button>)}
    </details>}
    {refs.length > 0 && <small>Exclusão bloqueada · {refs.join(' · ')}</small>}
    {anterior && !leitura && !alterado && <button disabled={!!refs.length} onClick={async () => {
      if (await pedirConfirmacao('Excluir o marcador e seus vínculos com o guia?')) salvar(guardarPonto(projeto, regiao, anterior));
    }}>Excluir marcador</button>}
  </>;
}

export function Mapas({ caminho }: { caminho?: string }) {
  const { projeto, alterar, executar, importarMapa, importarCatalogo, podeImportar, indice: midias, navegar } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const indice = useMemo(() => indexarMapa(projeto), [projeto.rascunho]);
  const { mapa, camadas, regioes, pontos } = indice;
  const ctx = useMemo(() => indexarMarcadores(projeto, indice), [projeto, indice]);
  const [bases, identificar] = useState<{ mapa: ObjetoJson; midias: ProjetoDeGuia['biblioteca']; dados: Map<string, BaseRaster> }>();
  const [dialogo, abrirDialogo] = useState<'importar' | 'exportar'>();
  useEffect(() => {
    let ativo = true;
    identificarBases(projeto).then(dados => {
      if (ativo) identificar({ mapa, midias: projeto.biblioteca, dados });
    }).catch(falha => { if (ativo) avisar(mensagemDeErro(falha)); });
    return () => { ativo = false; };
  }, [mapa, projeto.biblioteca]);
  const identificadas = bases?.mapa === mapa && bases.midias === projeto.biblioteca ? bases.dados : undefined;
  const { catalogo, mapa: fonte } = projeto.rascunho;
  const partes = caminho?.split('/') ?? [];
  const alvo = partes[2] === 'regioes' && Array.isArray(mapa.regioes) ? mapa.regioes[Number(partes[3])] : undefined;
  const alvoPonto = objeto(alvo) && partes[4] === 'marcadores' && Array.isArray(alvo.marcadores) ? alvo.marcadores[Number(partes[5])] : undefined;
  const alvoCamada = partes[2] === 'camadas' && Array.isArray(mapa.camadas) ? mapa.camadas[Number(partes[3])] : undefined;
  const [reg, escolherRegiao] = useState(objeto(alvo) ? chave(alvo) : undefined);
  const camadaAlvo = objeto(alvoCamada) ? alvoCamada : objeto(alvoPonto) ? indice.porCamada.get(texto(alvoPonto.camada)) : undefined;
  const [cam, escolherCamada] = useState(camadaAlvo && chave(camadaAlvo));
  const [pt, escolherPonto] = useState(objeto(alvoPonto) ? chave(alvoPonto) : undefined);
  const [painel, abrir] = useState<Grupo | 'mapa' | 'ponto'>(objeto(alvoPonto) ? 'ponto' :
    partes[2] === 'camadas' ? 'camadas' : partes[2] === 'regioes' ? 'regioes' : 'mapa');
  const [criacao, criar] = useState<Grupo>();
  const [busca, buscar] = useState('');
  const [buscaEstrutura, buscarEstrutura] = useState('');
  const [filtro, filtrar] = useState('');
  const [regional, limitar] = useState(false);
  const [camadaFiltro, filtrarCamada] = useState('');
  const [ocultas, ocultar] = useState(new Set<string>());
  const [limite, mostrar] = useState(50);
  const [operacao, ferramenta] = useState<{ modo: Modo; base: ProjetoDeGuia }>();
  const modo = operacao?.base === projeto ? operacao.modo : 'navegar';
  const [rascunho, editar] = useState<Rascunho>();
  const [fila, exibirFila] = useState(partes[2] === 'pendentes');
  const [proximo, sugerir] = useState<string>();
  const [imagemConfirmada, conferirImagem] = useState('');
  const [erro, avisar] = useState('');
  const [lista, exibirLista] = useState(true);
  const [propriedades, exibirPropriedades] = useState(true);
  const abrirDiagnostico = useRef(partes[2] === 'pendentes');
  useEffect(() => {
    if (!abrirDiagnostico.current || !identificadas) return;
    abrirDiagnostico.current = false;
    const registro = projeto.cartografia?.pendentes[Number(partes[3])];
    if (registro) escolherPendente(registro);
  }, [identificadas, projeto, caminho]);
  const pendente = rascunho?.base === projeto ? rascunho.pendente : undefined;
  const regiao = pendente ? ctx.regioes.get(pendente.regiao) : regioes.find(r => chave(r) === reg) ?? regioes[0];
  const camada = camadas.find(c => chave(c) === cam) ?? camadas[0];
  const selecionado = regiao && itens(regiao.marcadores).find(v => chave(v) === pt);
  const atual = rascunho?.base === projeto ? rascunho : selecionado && { base: projeto, ponto: selecionado, anterior: selecionado };
  const tamanho = useMemo(() => regiao && tamanhoRegiao(regiao), [regiao]);
  const imagem = texto(regiao?.imagem);
  const local = midias.find(m => m.referencia === imagem)?.local;
  const chaveImagem = regiao ? chave(regiao) + imagem : '';
  const conferir = useCallback((igual: boolean) => conferirImagem(igual ? chaveImagem : ''), [chaveImagem]);
  const resultados = useMemo(() => {
    const termo = normalizar(busca.trim());
    return pontos.filter(v => {
      if (regional && v.regiao !== regiao || camadaFiltro && v.ponto.camada !== camadaFiltro) return false;
      if (!termo && !filtro) return true;
      const dados = indice.analisar(v.regiao, v.ponto);
      if (filtro === 'vinculados' && !dados.vinculado || filtro === 'livres' && dados.vinculado ||
        filtro === 'spoilers' && v.ponto.spoiler == null || filtro === 'pendentes' && !dados.problemas.length) return false;
      return !termo || normalizar(dados.termos).includes(termo);
    });
  }, [indice, busca, filtro, regional, regiao, camadaFiltro]);
  const visiveis = useMemo(() => {
    const filtrados = resultados.filter(v => v.regiao === regiao && !ocultas.has(texto(v.ponto.camada))).map(v => v.ponto);
    return { amostra: amostraVisivel(filtrados, 500, selecionado), total: filtrados.length };
  }, [resultados, regiao, ocultas, selecionado]);

  const selecionarNaImagem = useCallback((ponto: ObjetoJson) => {
    if (modo === 'navegar' && rascunho?.base !== projeto) localizar(ponto);
  }, [modo, rascunho, projeto, indice]);

  function cancelar() {
    editar(undefined);
    ferramenta(undefined);
    avisar('');
  }

  function escolherPendente(r: RegistroMarcador & { fora?: boolean }) {
    if (!identificadas) return;
    const analise = avaliarMarcador(ctx, r, identificadas);
    cancelar();
    sugerir(undefined);
    escolherPonto(undefined);
    abrir('ponto');
    exibirPropriedades(true);
    if (analise.regiao) escolherRegiao(chave(analise.regiao));
    editar({ base: projeto, ponto: { ...r.ponto, ...analise.posicao }, pendente: r });
  }

  function concluirPendente(fora?: boolean) {
    if (!pendente || !identificadas || !rascunho || rascunho.base !== projeto) return;
    try {
      const novo = fora === undefined ? confirmarMarcador(ctx, { ...pendente, posicao: provisoria }, identificadas)
        : atualizarFila(projeto, pendente, fora);
      const id = idMapa(pendente.ponto);
      const ids = [...ctx.pendentes.keys()];
      const seguinte = ids.slice(ids.indexOf(id) + 1).find(v => !ctx.pendentes.get(v)?.fora);
      sugerir(seguinte);
      if (fora === undefined) {
        const atualizada = indexarMapa(novo).porPonto.get(id)!;
        escolherPonto(chave(atualizada));
      }
      cancelar();
      alterar(novo);
    } catch (falha) { avisar(mensagemDeErro(falha)); }
  }

  async function selecionar(destino: typeof painel, r?: ObjetoJson, ponto?: ObjetoJson) {
    if (rascunho?.base === projeto && !await pedirConfirmacao('Descartar a edição provisória do marcador?')) return;
    cancelar();
    abrir(destino);
    exibirPropriedades(true);
    escolherPonto(ponto && chave(ponto));
    if (r && destino === 'camadas') escolherCamada(chave(r));
    else if (r) escolherRegiao(chave(r));
    if (ponto) {
      const c = indice.porCamada.get(texto(ponto.camada));
      if (c) escolherCamada(chave(c));
    }
  }

  function localizar(ponto: ObjetoJson) {
    selecionar('ponto', pontos.find(v => v.ponto === ponto)?.regiao, ponto);
  }

  function confirmar() {
    if (!regiao || !rascunho || rascunho.base !== projeto) return;
    try {
      const novo = guardarPonto(projeto, regiao, rascunho.anterior, rascunho.ponto);
      const atualizada = itens(objetoOuVazio(novo.rascunho.mapa?.mapa).regioes).find(r => chave(r) === chave(regiao))!;
      const ponto = rascunho.anterior ?? itens(atualizada.marcadores).at(-1)!;
      escolherPonto(chave(ponto));
      escolherCamada(chave(indice.porCamada.get(texto(rascunho.ponto.camada))!));
      cancelar();
      alterar(novo);
    } catch (falha) { avisar(mensagemDeErro(falha)); }
  }

  function adicionar(grupo: Grupo, titulo: string) {
    if (!titulo) return;
    try {
      const novo = editarEstrutura(projeto, grupo, undefined, { titulo });
      const registro = itens(objetoOuVazio(novo.rascunho.mapa?.mapa)[grupo]).at(-1)!;
      criar(undefined);
      selecionar(grupo, registro);
      alterar(novo);
    } catch (falha) { avisar(mensagemDeErro(falha)); }
  }

  async function definir(p: ProjetoDeGuia, ref: string, medidas?: Tamanho) {
    if (!regiao) return p;
    const confirmar = !itens(regiao.marcadores).length || await pedirConfirmacao(
      'A imagem ou o enquadramento pode mudar. As coordenadas atuais serão mantidas, inclusive se ficarem fora dos limites. Continuar?');
    return confirmar ? definirImagem(p, regiao, ref, medidas, true) : projeto;
  }

  function posicionar(posicao: Posicao) {
    if (pendente && modo === 'pendente' && identificadas) {
      const base = identificadas.get(pendente.regiao);
      editar({ base: projeto, ponto: { ...pendente.ponto, ...posicao },
        pendente: { ...pendente, base, posicao, estado: 'proposta' } });
      ferramenta(undefined);
      avisar('');
      return;
    }
    if (!regiao || !camada && modo !== 'mover') return;
    const anterior = modo === 'mover' ? selecionado : undefined;
    const ponto = anterior ? { ...anterior, ...posicao } : novoPonto(idMapa(camada!), posicao, modo === 'duplicar' ? selecionado : undefined);
    editar({ base: projeto, anterior, ponto });
    abrir('ponto');
    exibirPropriedades(true);
    ferramenta(undefined);
    avisar('');
  }

  if (!fonte) return <div className="campos-editor">
    <p>{catalogo?.mapa ? 'O catálogo anuncia um mapa. Importe a fonte correspondente.' :
      catalogo ? 'Crie um mapa raster opcional ou importe uma fonte oficial.' : 'Adicione a entrada do catálogo para criar um mapa.'}</p>
    {!catalogo && <button className="botao" disabled={!podeImportar} onClick={importarCatalogo}>Importar catálogo</button>}
    {catalogo && catalogo.mapa === undefined && <button className="botao principal" onClick={() => {
      try { alterar(criarMapa(projeto)); } catch (falha) { avisar(mensagemDeErro(falha)); }
    }}>Criar mapa</button>}
    <button className="botao" disabled={!podeImportar} onClick={importarMapa}>Importar mapa</button>
    {erro && <p role="alert">{erro}</p>}
  </div>;
  if (!objeto(fonte.mapa)) return <p role="alert">Fonte de mapa inválida. Confira os arquivos da importação.</p>;
  const provisoria = rascunho?.base === projeto && tamanho && dentro(tamanho, rascunho.ponto.x, rascunho.ponto.y)
    ? { x: rascunho.ponto.x as number, y: rascunho.ponto.y as number } : undefined;
  const bloqueado = rascunho?.base === projeto || modo !== 'navegar';
  const versao = texto(objetoOuVazio(catalogo?.mapa).versao);
  const termoEstrutura = normalizar(buscaEstrutura);
  const corresponde = (r: ObjetoJson) => !termoEstrutura || normalizar(tituloMapa(r) + ' ' + idMapa(r)).includes(termoEstrutura);
  return <div className="editor-mapa" onKeyDown={e => {
    if (!criacao && !dialogo && e.key === 'Escape') { e.stopPropagation(); cancelar(); }
  }}>
    {dialogo === 'importar' && identificadas && <ImportarMarcadores ctx={ctx} bases={identificadas} fechar={() => abrirDialogo(undefined)} />}
    {dialogo === 'exportar' && identificadas && <ExportarMarcadores ctx={ctx} bases={identificadas} fechar={() => abrirDialogo(undefined)} />}
    {criacao && <Dialogo titulo={criacao === 'regioes' ? 'Nova região' : 'Nova camada'} fechar={() => criar(undefined)}>
      <form className="formulario-dialogo" onSubmit={e => {
        e.preventDefault();
        adicionar(criacao, texto(new FormData(e.currentTarget).get('titulo')).trim());
      }}>
        <label>Título<input name="titulo" autoFocus required pattern=".*\S.*" /></label>
        <div className="acoes-lista">
          <button type="button" onClick={() => criar(undefined)}>Cancelar</button>
          <button type="submit" className="principal">Criar</button>
        </div>
      </form>
    </Dialogo>}
    <div className="ferramentas-mapa">
      <button aria-pressed={lista} onClick={() => exibirLista(!lista)}>Explorar</button>
      <button disabled={bloqueado} onClick={() => selecionar('mapa')}>Mapa · {tituloMapa(mapa)}</button>
      <button disabled={bloqueado || !identificadas} onClick={() => abrirDialogo('importar')}>Importar marcadores</button>
      <button disabled={bloqueado || !identificadas} onClick={() => abrirDialogo('exportar')}>Exportar marcadores</button>
      <button disabled={bloqueado || !identificadas} aria-pressed={fila && lista} onClick={() => {
        exibirFila(!fila || !lista);
        exibirLista(true);
      }}>Marcadores pendentes ({ctx.pendentes.size})</button>
      {!bloqueado && proximo && ctx.pendentes.has(proximo) &&
        <button onClick={() => escolherPendente(ctx.pendentes.get(proximo)!)}>Próximo pendente</button>}
      <button disabled={bloqueado || !regiao || avancada(regiao) || !tamanho || !imagem || !camada || !indice.porCamada.has(idMapa(camada))}
        onClick={() => ferramenta({ modo: 'novo', base: projeto })}>Novo marcador</button>
      {bloqueado && <button onClick={cancelar}>Cancelar · Esc</button>}
      <button aria-pressed={propriedades} onClick={() => exibirPropriedades(!propriedades)}>Propriedades</button>
    </div>
    {(!Array.isArray(mapa.camadas) || !Array.isArray(mapa.regioes)) &&
      <p role="alert">Coleções inválidas. Confira a fonte importada e os diagnósticos.</p>}
    <div className="grade-mapa">
      {lista && <fieldset className="painel-mapa" disabled={bloqueado}>
        {fila && identificadas ? <FilaMarcadores ctx={ctx} bases={identificadas} selecionar={escolherPendente} /> : <>
        <input type="search" aria-label="Buscar regiões e camadas" placeholder="Região ou camada" value={buscaEstrutura}
          onChange={e => buscarEstrutura(e.currentTarget.value)} />
        <details open><summary>Regiões ({regioes.length})</summary>
          {regioes.filter(corresponde).map(r => <button key={chave(r)} aria-current={regiao === r} onClick={() => selecionar('regioes', r)}>
            {tituloMapa(r)} · {itens(r.marcadores).length}{avancada(r) && ' · Blocos'}
          </button>)}
          <button disabled={!Array.isArray(mapa.regioes)} onClick={() => criar('regioes')}>Adicionar região</button>
        </details>
        <details open><summary>Camadas ({camadas.length})</summary>
          {camadas.filter(corresponde).map(c => <div className="linha-vinculo" key={chave(c)}>
            <input type="checkbox" aria-label={'Mostrar ' + tituloMapa(c)} checked={!ocultas.has(idMapa(c))} onChange={e => {
              const novas = new Set(ocultas);
              if (e.currentTarget.checked) novas.delete(idMapa(c));
              else novas.add(idMapa(c));
              ocultar(novas);
            }} />
            <button aria-current={camada === c} onClick={() => selecionar('camadas', c)}>{tituloMapa(c)} · {indice.contagem.get(idMapa(c)) ?? 0}</button>
          </div>)}
          <button disabled={!Array.isArray(mapa.camadas)} onClick={() => criar('camadas')}>Adicionar camada</button>
        </details>
        <details open><summary>Marcadores ({resultados.length})</summary>
          <input type="search" placeholder="Buscar marcadores" aria-label="Buscar marcadores" value={busca}
            onChange={e => { buscar(e.currentTarget.value); mostrar(50); }} />
          <label className="check"><input type="checkbox" checked={regional} onChange={e => limitar(e.currentTarget.checked)} /> Região atual</label>
          <select aria-label="Filtrar camada" value={camadaFiltro} onChange={e => filtrarCamada(e.currentTarget.value)}>
            <option value="">Todas as camadas</option>
            {camadas.map(c => <option key={chave(c)} value={idMapa(c)}>{tituloMapa(c)}</option>)}
          </select>
          <select aria-label="Filtrar marcadores" value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
            <option value="">Todos</option><option value="vinculados">Com referências</option>
            <option value="livres">Sem referências</option><option value="spoilers">Com spoilers</option>
            <option value="pendentes">Com pendências</option>
          </select>
          {resultados.slice(0, limite).map(({ ponto, regiao: r }) => <button key={chave(ponto)} aria-current={ponto === selecionado}
            onClick={() => localizar(ponto)}>{tituloMapa(ponto)}<small>{tituloMapa(r)} · {idMapa(ponto)}</small></button>)}
          {resultados.length > limite && <button onClick={() => mostrar(limite + 50)}>Mostrar mais</button>}
        </details>
        </>}
      </fieldset>}
      <div className="centro-mapa">
        <small role="status">{modo === 'pendente' ? 'Clique na imagem para posicionar ' + tituloMapa(pendente!.ponto) :
          modo !== 'navegar' ? 'Clique na imagem para ' + (modo === 'mover' ? 'reposicionar ' + tituloMapa(selecionado!) : 'criar · ' + tituloMapa(camada!)) :
          provisoria ? 'Posição provisória · X ' + provisoria.x + ' · Y ' + provisoria.y :
          regiao ? tituloMapa(regiao) + ' · ' + visiveis.total + ' pontos no filtro' : 'Adicione uma região e uma camada.'}</small>
        {!regiao ? <p>Crie uma região para escolher a imagem.</p> : avancada(regiao) ?
          <p>Terreno em blocos · Consulte os pontos e seus vínculos na lista.</p> :
          <Cartografia key={chaveImagem} imagem={imagem} local={local} tamanho={tamanho} conferirImagem={conferir}
            pontos={visiveis.amostra} selecionado={selecionado} provisoria={provisoria}
            selecionar={selecionarNaImagem} posicionando={modo === 'navegar' ? undefined : posicionar}
            medir={bloqueado || importado(projeto, 'regioes', regiao) ? undefined : medidas => executar(() => definir(projeto, imagem, medidas))} />}
        {regiao && !avancada(regiao) && !tamanho && <small className="texto-erro">Dimensões pendentes ou inválidas. Confira a imagem.</small>}
        {visiveis.total > 500 && <small>Primeiros 500 pontos na imagem. Refine a busca ou selecione um resultado para localizar.</small>}
        {!propriedades && erro && <p role="alert" className="texto-erro">{erro}</p>}
      </div>
      {propriedades && <aside className="painel-mapa">
        {erro && <p role="alert" className="texto-erro">{erro}</p>}
        {pendente && identificadas ? <PainelPendente key={idMapa(pendente.ponto)} ctx={ctx} bases={identificadas} registro={pendente} posicao={provisoria}
          pronto={imagemConfirmada === chaveImagem} movendo={modo === 'pendente'} cancelar={cancelar}
          posicionar={() => ferramenta({ modo: 'pendente', base: projeto })}
          mudar={r => {
            ferramenta(undefined);
            const analise = avaliarMarcador(ctx, r, identificadas);
            editar({ base: projeto, ponto: { ...r.ponto, ...analise.posicao }, pendente: r });
            avisar('');
          }}
          guardar={concluirPendente} confirmar={() => concluirPendente()} /> :
        modo !== 'navegar' ? <p>Clique na imagem ou use Enter no painel para posicionar na mira. Arraste para navegar. Esc cancela.</p> :
        painel === 'ponto' && atual && regiao ? <PropriedadesPonto key={selecionado ? chave(selecionado) : 'novo'}
          indice={indice} regiao={regiao} rascunho={atual} alterar={ponto => editar({ ...atual, ponto })}
          cancelar={cancelar} confirmar={confirmar} localizar={localizar} ferramenta={modo => ferramenta({ modo, base: projeto })} /> :
          painel === 'regioes' && regiao || painel === 'camadas' && camada ?
          <Estrutura grupo={painel} registro={(painel === 'regioes' ? regiao : camada)!} definir={definir} localizar={localizar} /> :
          <>
            <h3>Mapa do guia</h3><small>{idMapa(mapa)} · Formato 2</small>
            <label data-campo="titulo">Título<input value={texto(mapa.titulo)} onChange={e => alterar(alterarMapa(projeto, { titulo: e.currentTarget.value }))} /></label>
            <label data-campo="credito">Crédito<textarea value={texto(mapa.credito)} onChange={e => alterar(alterarMapa(projeto, { credito: e.currentTarget.value || undefined }))} /></label>
            {catalogo ? <label>Revisão do mapa<input data-campo="versao" value={versao}
              onChange={e => alterar(alterarRevisaoDoMapa(projeto, e.currentTarget.value))} />
              {!ehVersao(versao) && <small className="texto-erro">Use uma revisão como 1.0.0.</small>}
            </label> : <button disabled={!podeImportar} onClick={importarCatalogo}>Importar catálogo</button>}
            <button onClick={() => navegar('validacao')}>Ver diagnósticos</button>
          </>}
      </aside>}
    </div>
  </div>;
}
