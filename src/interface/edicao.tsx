import { lazy, Suspense, useDeferredValue, useMemo, useState } from 'react';
import { diagnosticarProjeto, type Diagnostico } from '../editorial/validacao.ts';
import { editorDoCaminho, secoes, valorNoCaminho } from '../editorial/navegacao.ts';
import { estados, Publicacao, Validacao } from './publicacao.tsx';
import { escreverJson } from '../editorial/json.ts';
import type { ProjetoDeGuia, ProjetoDeLeitura } from '../editorial/projeto.ts';
import { texto, type Secao } from '../editorial/editores.ts';
import { Checklist, type SelecaoChecklist } from './checklist.tsx';
import { objeto, type ObjetoJson } from '../editorial/json.ts';
import { Geral } from './geral.tsx';
import { Colecoes } from './colecoes.tsx';
import { Preparacao } from './preparacao.tsx';
import { Roteiro, type Selecao } from './roteiro.tsx';
import { capitulosDe, chave, passosDe } from '../editorial/roteiro.ts';
import { indexarMidias } from '../editorial/biblioteca.ts';
import { ContextoMidias } from './imagem.tsx';
import { Midias } from './midias.tsx';
import { Mapas } from './mapas.tsx';
import { Fontes } from './fontes.tsx';
import { PreviaDoGuia } from './previa/ficha.tsx';
import { prepararVisualizacao } from '../editorial/visualizacao.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { emDesktop, visualizarGuia } from '../nativo/arquivos.ts';

export { secoes };

const ImportarInformacoes = lazy(() => import('./importar-informacoes.tsx'));
const ExportarInformacoes = lazy(() => import('./exportar-informacoes.tsx'));

export function Leitura({ projeto }: { projeto: ProjetoDeLeitura }) {
  const limite = 24_000;
  const json = useMemo(() => escreverJson(projeto.original, 2), [projeto.original]);
  return (
    <section className="secao-editor somente-leitura">
      <h2>Somente leitura</h2>
      <p>O arquivo foi identificado como {projeto.formatoOrigem}. A edição desse formato ainda não está disponível. Salve uma cópia no projeto ou exporte o JSON original.</p>
      <details>
        <summary>Consultar JSON</summary>
        {json.length > limite && <p className="dica">A consulta exibe os primeiros 24 mil caracteres. A exportação inclui o arquivo inteiro.</p>}
        <pre tabIndex={0} aria-label="Conteúdo do JSON">{json.slice(0, limite)}</pre>
      </details>
    </section>
  );
}

export type EditorProps = {
  projeto: ProjetoDeGuia;
  secao: Secao;
  navegar: (secao: Secao) => void;
  podeImportar: boolean;
  ocupado: boolean;
  executar: (tarefa: () => Promise<ProjetoDeGuia | undefined>) => void;
  alterar: (projeto: ProjetoDeGuia) => void;
  importarCatalogo: () => void;
  importarMapa: () => void;
};

export function Editor(props: EditorProps) {
  const { projeto, secao, navegar, alterar, ocupado } = props;
  const [previa, mostrarPrevia] = useState(false);
  const [intercambio, abrirIntercambio] = useState<'importar' | 'exportar'>();
  const fecharIntercambio = () => abrirIntercambio(undefined);
  const [abrindo, setAbrindo] = useState(false);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string }>();
  const [alvoPrevia, focarPrevia] = useState<{ regiao: number; ponto: number }>();
  const diferido = useDeferredValue(projeto);
  const dadosParaValidar = previa || secao === 'validacao' || secao === 'publicacao' ? projeto : diferido;
  const indice = useMemo(() => indexarMidias(projeto, true), [projeto.rascunho, projeto.original, projeto.biblioteca, projeto.idSugerido]);
  const indiceMidias = useMemo(() => {
    const biblioteca = new Set(projeto.biblioteca?.map(item => item.referencia));
    return indice.filter(m => m.usos.length || !m.importada || biblioteca.has(m.referencia));
  }, [indice, projeto.biblioteca]);
  const indiceParaValidar = dadosParaValidar === projeto ? indice : undefined;
  const diagnostico = useMemo(() => diagnosticarProjeto(dadosParaValidar, indiceParaValidar), [dadosParaValidar, indiceParaValidar]);
  const [alvos, setAlvos] = useState<Partial<Record<Secao, string>>>({});
  const [visita, setVisita] = useState(0);
  const [selecao, selecionar] = useState<Selecao>();
  const [checklist, selecionarChecklist] = useState<SelecaoChecklist>();
  const [caminhoPreparo, preparar] = useState<string>();
  const [caminhoMapa, selecionarMapa] = useState<string>();
  const [caminhoMidia, selecionarMidia] = useState<string>();
  const [midia, selecionarReferencia] = useState<Diagnostico['midia']>();
  const [problema, mostrarProblema] = useState<{ dados: Diagnostico; projeto: ProjetoDeGuia; secao: Secao }>();
  const [posicaoColecao, selecionarPosicao] = useState<number>();
  const [caminhoFonte, selecionarFonte] = useState<string>();
  function abrirSecao(destino: Secao) {
    if (destino === 'midias') {
      selecionarMidia(undefined);
      selecionarReferencia(undefined);
    }
    if (destino === 'fontes') selecionarFonte(undefined);
    if (destino === 'mapas') selecionarMapa(undefined);
    navegar(destino);
  }

  function abrirConquista(id: string) {
    selecionarPosicao(undefined);
    setAlvos({ ...alvos, conquistas: id });
    setVisita(visita + 1);
    navegar('conquistas');
  }

  function abrirChecklist(lista: ObjetoJson, item?: ObjetoJson) {
    selecionarChecklist({ lista: chave(lista), item: item && chave(item) });
    setVisita(visita + 1);
    navegar('checklist');
  }

  function selecionarRoteiro(c: ObjetoJson, passo?: ObjetoJson) {
    selecionar({ capitulo: chave(c), passo: passo && chave(passo) });
    navegar('roteiro');
  }

  function abrirRoteiro(id: string, passoId?: string) {
    const c = capitulosDe(projeto).find(v => v.id === id);
    if (!c) return;
    const passo = passosDe(c).find(v => passoId && v.id === passoId);
    selecionarRoteiro(c, passo);
  }

  function ir(caminho: string, diagnostico?: Diagnostico) {
    const [, raiz, campo, indice, propriedade, posicao, detalhe, subcampo] = caminho.split('/');
    const destino = diagnostico?.confirmarUrl ? 'publicacao' : diagnostico?.midia ? 'midias' : editorDoCaminho(caminho);
    if (!destino) return;
    if (diagnostico) mostrarProblema({ dados: diagnostico, projeto, secao: destino });
    else mostrarProblema(undefined);
    const registro = valorNoCaminho(projeto.rascunho, '/' + raiz + '/' + campo + '/' + indice);
    const filho = valorNoCaminho(projeto.rascunho, caminho.split('/').slice(0, 6).join('/'));
    if (destino === 'roteiro') {
      selecionar(objeto(registro) ? { capitulo: chave(registro), passo: propriedade === 'passos' && objeto(filho) ? chave(filho) : undefined } : undefined);
    } else if (destino === 'checklist') {
      selecionarChecklist(objeto(registro) ? { lista: chave(registro), item: propriedade === 'itens' && objeto(filho) ? chave(filho) : undefined } : undefined);
    } else if (destino === 'preparacao') preparar(caminho);
    else if (destino === 'mapas') selecionarMapa(caminho);
    else if (destino === 'midias') {
      selecionarReferencia(diagnostico?.midia);
      selecionarMidia(diagnostico?.midia ? undefined : caminho);
    } else if (destino === 'fontes') selecionarFonte(caminho);
    else if (destino === 'edicoes' || destino === 'expansoes' || destino === 'conquistas') {
      selecionarPosicao(objeto(registro) ? Number(indice) : undefined);
      setAlvos({ ...alvos, [destino]: objeto(registro) ? texto(registro.id) : '' });
    }
    navegar(destino);
    setVisita(visita + 1);
    requestAnimationFrame(() => {
      if (destino === 'publicacao') {
        const alvo = document.querySelector<HTMLElement>('.lista-inventario [data-referencia="' + CSS.escape(diagnostico?.midia?.referencia ?? '') + '"]');
        alvo?.scrollIntoView({ block: 'center' });
        alvo?.querySelector('input')?.focus({ preventScroll: true });
        return;
      }
      const alvoCampo = destino === 'mapas' ? raiz === 'catalogo' ? 'versao' : detalhe ?? propriedade ?? campo :
        destino === 'geral' ?
        caminho === '/catalogo' && !projeto.rascunho.catalogo ? 'arquivos' : caminho.startsWith('/catalogo/ficha/') ? indice : campo :
        destino === 'midias' || destino === 'fontes' ? campo : destino === 'preparacao' ? posicao ?? indice :
        destino === 'roteiro' && propriedade === 'passos' || destino === 'checklist' && propriedade === 'itens' ? detalhe : propriedade;
      const painel = document.querySelector<HTMLElement>('.area-editor');
      const campoAlvo = painel?.querySelector<HTMLElement>('[data-campo="' + CSS.escape(alvoCampo ?? '') + '"]');
      const alvo = campoAlvo ?? painel?.querySelector<HTMLElement>('.propriedades, .campos-editor, aside.painel-mapa') ?? painel;
      if (alvo instanceof HTMLDetailsElement) alvo.open = true;
      const detalhes = alvo?.closest('details');
      if (detalhes) detalhes.open = true;
      const campoTexto = alvoCampo === 'instrucoes' ? subcampo : alvoCampo === 'paragrafos' ? detalhe :
        alvoCampo === 'sobrePlatina' ? indice : undefined;
      const textoAlvo = campoTexto && alvo?.querySelectorAll('textarea')[Number(campoTexto)];
      if (textoAlvo) {
        textoAlvo.scrollIntoView({ block: 'center' });
        textoAlvo.focus({ preventScroll: true });
        return;
      }
      alvo?.scrollIntoView({ block: 'start' });
      const controle = alvo?.matches('input, textarea, select') ? alvo : alvo?.querySelector<HTMLElement>('input, textarea, select');
      controle?.focus({ preventScroll: true });
    });
  }

  function simular(regiao: ObjetoJson, ponto: ObjetoJson) {
    focarPrevia({ regiao: chave(regiao), ponto: chave(ponto) });
    mostrarPrevia(true);
  }

  async function visualizar(trocar: boolean) {
    setAbrindo(true);
    setAviso(undefined);
    try {
      const { pedido, mapaPendente } = await prepararVisualizacao(projeto);
      const aberta = await visualizarGuia(pedido, trocar);
      if (aberta && mapaPendente) {
        setAviso({ erro: false, texto: 'A ficha abriu sem o mapa. Complete as camadas, regiões e imagens em Mapas.' });
      }
    } catch (erro) {
      setAviso({ erro: true, texto: mensagemDeErro(erro) });
    } finally {
      setAbrindo(false);
    }
  }

  return <ContextoMidias.Provider value={{ ...props, indice: indiceMidias, ir, navegar: abrirSecao, simular }}><div className="editor">
    <PreviaDoGuia aberta={previa} alvoMapa={alvoPrevia} fechar={() => mostrarPrevia(false)} projeto={projeto} indice={indice}
      diagnostico={diagnostico} corrigir={(caminho, d) => {
        mostrarPrevia(false);
        if (caminho && (editorDoCaminho(caminho) || d?.midia)) ir(caminho, d);
        else navegar('validacao');
      }} />
    <div className="cabecalho-lista">
      <h2>{secoes[secao]}</h2>
      <div className="acoes-lista">
        {emDesktop && <>
          <button className="botao principal" disabled={ocupado || abrindo} onClick={() => visualizar(false)}>
            {abrindo ? 'Abrindo visualização…' : 'Visualizar na Casa da Platina'}
          </button>
          <button className="botao" disabled={ocupado || abrindo} onClick={() => visualizar(true)}
            title="Selecionar outro executável e abrir a visualização">Trocar executável</button>
        </>}
        <button className={emDesktop ? 'botao' : 'botao principal'} disabled={ocupado} aria-haspopup="dialog"
          onClick={() => { focarPrevia(undefined); mostrarPrevia(true); }}>Prévia interna</button>
        {secao !== 'validacao' && <button className="botao painel-validacao" onClick={() => navegar('validacao')}>
          Validação · {dadosParaValidar !== projeto ? 'Verificando…' : estados[diagnostico.estado]}
        </button>}
      </div>
    </div>
    {aviso && <div className="aviso-revisao">
      <span role={aviso.erro ? 'alert' : 'status'} className={aviso.erro ? 'texto-erro' : undefined}>{aviso.texto}</span>
      <button className="botao" onClick={() => setAviso(undefined)}>Fechar aviso</button>
    </div>}
    {problema && problema.projeto === projeto && problema.secao === secao && secao !== 'publicacao' && <div className="aviso-revisao" role="status">
      <strong>{problema.dados.nivel} · {problema.dados.mensagem}</strong>
      <small>{problema.dados.caminho} {problema.dados.codigo}</small>
      <button className="botao" onClick={() => navegar('validacao')}>Voltar à validação</button>
    </div>}
    <fieldset className="area-editor" disabled={ocupado} aria-label={secoes[secao]}>
      {['geral', 'preparacao', 'midias', 'fontes'].includes(secao) && <div className="acoes-lista">
        <button className="botao intercambio-informacoes" aria-haspopup="dialog" onClick={() => abrirIntercambio('importar')}>
          {secao === 'preparacao' ? 'Importar preparação' : 'Importar informações'}
        </button>
        <button className="botao" aria-haspopup="dialog" onClick={() => abrirIntercambio('exportar')}>Exportar informações</button>
        <Suspense fallback={<small>Carregando…</small>}>
          {intercambio === 'importar' && <ImportarInformacoes fechar={fecharIntercambio} />}
          {intercambio === 'exportar' && <ExportarInformacoes fechar={fecharIntercambio} />}
        </Suspense>
      </div>}
      {secao === 'validacao' ? <Validacao resultado={diagnostico} corrigir={d => ir(d.caminho!, d)} /> :
        secao === 'publicacao' ? <Publicacao resultado={diagnostico} corrigir={d => ir(d.caminho!, d)} /> :
        secao === 'geral' ? <Geral {...props} /> :
        secao === 'mapas' ? <Mapas key={visita} caminho={caminhoMapa} /> :
        secao === 'midias' ? <Midias key={visita} caminho={caminhoMidia} referencia={midia} /> :
        secao === 'fontes' ? <Fontes key={visita} caminho={caminhoFonte} /> :
        secao === 'preparacao' ? <Preparacao key={visita} {...props} caminho={caminhoPreparo} /> :
        secao === 'roteiro' ? <Roteiro key={visita} {...props} selecao={selecao} selecionar={selecionar}
          abrir={abrirConquista} abrirChecklist={abrirChecklist} /> :
        secao === 'checklist' ? <Checklist key={visita} projeto={projeto} alterar={alterar} selecao={checklist}
          selecionar={selecionarChecklist} abrir={abrirConquista} roteiro={selecionarRoteiro} /> :
        <Colecoes key={secao + visita} tipo={secao} projeto={projeto} alterar={alterar} abrirRoteiro={abrirRoteiro} abrirChecklist={abrirChecklist}
          posicao={posicaoColecao} alvo={alvos[secao] ?? ''} selecionar={id => { selecionarPosicao(undefined); setAlvos({ ...alvos, [secao]: id }); }} />}
    </fieldset>
  </div></ContextoMidias.Provider>;
}
