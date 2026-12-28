import { useDeferredValue, useMemo, useState } from 'react';
import { diagnosticarProjeto, type DiagnosticoDoProjeto } from '../editorial/validacao.ts';
import { escreverJson } from '../editorial/json.ts';
import type { ProjetoDeGuia, ProjetoDeLeitura } from '../editorial/projeto.ts';
import type { ProblemaDoContrato } from '../contrato-dos-guias/diagnosticos.ts';

import { fichaDe, itens, registros, texto, type Secao } from '../editorial/editores.ts';
import { Checklist, type SelecaoChecklist } from './checklist.tsx';
import type { ObjetoJson } from '../editorial/json.ts';
import { Geral } from './geral.tsx';
import { Colecoes } from './colecoes.tsx';
import { Preparacao } from './preparacao.tsx';
import { Roteiro, type Selecao } from './roteiro.tsx';
import { capitulosDe, chave, passosDe } from '../editorial/roteiro.ts';
import { indexarMidias } from '../editorial/biblioteca.ts';
import { ContextoMidias } from './imagem.tsx';
import { Midias } from './midias.tsx';
import { Fontes } from './fontes.tsx';

export const secoes = {
  geral: 'Informações gerais',
  edicoes: 'Plataformas e edições',
  expansoes: 'Expansões',
  preparacao: 'Antes de começar',
  roteiro: 'Roteiro',
  checklist: 'Checklist',
  conquistas: 'Conquistas',
  midias: 'Mídias',
  fontes: 'Fontes e créditos',
};

const estados = {
  rascunho: 'Rascunho incompleto',
  invalido: 'Estrutura inválida',
  estrutural: 'Estrutura válida',
  publicavel: 'Pronto para revisão editorial',
};

function Problema({ dados, nivel, ir }: { dados: ProblemaDoContrato; nivel: string; ir: (caminho: string) => void }) {
  return (
    <div className="diagnostico">
      <p className="rotulo-diagnostico">{nivel}</p>
      <p>{dados.mensagem}</p>
      <code>{dados.caminho}</code>
      <small>{dados.codigo === 'id_duplicado' ? 'Identificador duplicado' : dados.codigo === 'identidade_alterada' ? 'Alteração incompatível' : dados.codigo === 'referencia_invalida' ? 'Referência inválida' : dados.codigo === 'regra_editorial' ? 'Pendência editorial' : dados.codigo}</small>
      {/^\/(catalogo|ficha\/(preparacao|capitulos|listas|edicoes|expansoes|conquistas|descricao|capa|arte|sobrePlatina|informacoes|fontes|creditosDeMidia|validacao|capturas|justificativaDasCapturas))/.test(dados.caminho) &&
        <button className="botao" onClick={() => ir(dados.caminho)}>Ir ao editor</button>}
    </div>
  );
}

function Validacao({ resultado, atualizando, ir }: { resultado: DiagnosticoDoProjeto; atualizando: boolean; ir: (caminho: string) => void }) {
  return (
    <details id="validacao" className="painel-validacao">
      <summary>Validação · {atualizando ? 'Verificando…' : estados[resultado.estado]}</summary>
      <div aria-live="polite" aria-busy={atualizando}>
        {resultado.pendencias.length > 0 && <ul className="pendencias">{resultado.pendencias.map((item) => <li key={item}>{item}</li>)}</ul>}
        {resultado.estrutural && <Problema ir={ir} dados={resultado.estrutural} nivel="Primeiro problema estrutural" />}
        {resultado.publicacao && <Problema ir={ir} dados={resultado.publicacao} nivel="Primeiro problema de publicação" />}
        {resultado.estado === 'publicavel' && <p>O contrato oficial aceitou os dados. Entregue os arquivos para revisão de conteúdo, fontes e mídias.</p>}
      </div>
    </details>
  );
}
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
  const dadosParaValidar = useDeferredValue(projeto);
  const diagnostico = useMemo(() => diagnosticarProjeto(dadosParaValidar), [dadosParaValidar]);
  const [alvos, setAlvos] = useState<Partial<Record<Secao, string>>>({});
  const [visita, setVisita] = useState(0);
  const [selecao, selecionar] = useState<Selecao>();
  const [checklist, selecionarChecklist] = useState<SelecaoChecklist>();
  const [caminhoPreparo, preparar] = useState<string>();
  const [caminhoMidia, selecionarMidia] = useState<string>();
  const [caminhoFonte, selecionarFonte] = useState<string>();
  function abrirSecao(destino: Secao) {
    if (destino === 'midias') selecionarMidia(undefined);
    if (destino === 'fontes') selecionarFonte(undefined);
    navegar(destino);
  }
  const indiceMidias = useMemo(() => indexarMidias(projeto), [projeto.rascunho, projeto.original, projeto.biblioteca, projeto.idSugerido]);

  function abrirConquista(id: string) {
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

  function ir(caminho: string) {
    const [, , campo, indice, propriedade, posicao, detalhe, subcampo] = caminho.split('/');
    const destino = campo === 'capturas' || campo === 'justificativaDasCapturas' ? 'midias' :
      campo === 'fontes' || campo === 'creditosDeMidia' || campo === 'validacao' ? 'fontes' :
      campo === 'listas' ? 'checklist' : campo === 'capitulos' ? 'roteiro' :
      campo === 'preparacao' || campo === 'edicoes' || campo === 'expansoes' || campo === 'conquistas' ? campo : 'geral';
    if (destino === 'roteiro') {
      const c = capitulosDe(projeto)[Number(indice)];
      if (c) {
        const passo = propriedade === 'passos' && passosDe(c)[Number(posicao)];
        selecionar({ capitulo: chave(c), passo: passo ? chave(passo) : undefined });
      } else selecionar(undefined);
    } else if (destino === 'checklist') {
      const lista = itens(fichaDe(projeto.rascunho).listas)[Number(indice)];
      const item = propriedade === 'itens' ? itens(lista?.itens)[Number(posicao)] : undefined;
      selecionarChecklist(lista && { lista: chave(lista), item: item && chave(item) });
    } else if (destino === 'preparacao') preparar(caminho);
    else if (destino === 'midias') selecionarMidia(caminho);
    else if (destino === 'fontes') selecionarFonte(caminho);
    else if (destino !== 'geral') {
      const item = registros(projeto.rascunho, destino)[Number(indice)];
      setAlvos({ ...alvos, [destino]: texto(item?.id) });
    }
    navegar(destino);
    setVisita(visita + 1);
    requestAnimationFrame(() => {
      const alvoCampo = destino === 'geral' ? caminho.startsWith('/catalogo/ficha/') ? indice : campo :
        destino === 'midias' || destino === 'fontes' ? campo : destino === 'preparacao' ? posicao ?? indice :
        destino === 'roteiro' && propriedade === 'passos' || destino === 'checklist' && propriedade === 'itens' ? detalhe : propriedade;
      const painel = document.querySelector<HTMLElement>('.area-editor');
      const campoAlvo = painel?.querySelector<HTMLElement>('[data-campo="' + CSS.escape(alvoCampo ?? '') + '"]');
      const alvo = campoAlvo ?? painel?.querySelector<HTMLElement>('.propriedades, .campos-editor') ?? painel;
      if (alvo instanceof HTMLDetailsElement) alvo.open = true;
      const detalhes = alvo?.closest('details');
      if (detalhes) detalhes.open = true;
      const campoTexto = alvoCampo === 'instrucoes' ? subcampo : alvoCampo === 'paragrafos' ? detalhe : undefined;
      const textoAlvo = campoTexto && alvo?.querySelectorAll('textarea')[Number(campoTexto)];
      if (textoAlvo) {
        textoAlvo.scrollIntoView({ block: 'center' });
        textoAlvo.focus({ preventScroll: true });
        return;
      }
      alvo?.scrollIntoView({ block: 'start' });
      alvo?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
    });
  }

  return <ContextoMidias.Provider value={{ ...props, indice: indiceMidias, ir, navegar: abrirSecao }}><div className="editor">
    <div className="cabecalho-lista">
      <h2>{secoes[secao]}</h2>
      <Validacao resultado={diagnostico} atualizando={dadosParaValidar !== projeto} ir={ir} />
    </div>
    <fieldset className="area-editor" disabled={ocupado} aria-label={secoes[secao]}>
      {secao === 'geral' ? <Geral {...props} /> :
        secao === 'midias' ? <Midias key={visita} caminho={caminhoMidia} /> :
        secao === 'fontes' ? <Fontes key={visita} caminho={caminhoFonte} /> :
        secao === 'preparacao' ? <Preparacao key={visita} {...props} caminho={caminhoPreparo} /> :
        secao === 'roteiro' ? <Roteiro key={visita} {...props} selecao={selecao} selecionar={selecionar}
          abrir={abrirConquista} abrirChecklist={abrirChecklist} /> :
        secao === 'checklist' ? <Checklist key={visita} projeto={projeto} alterar={alterar} selecao={checklist}
          selecionar={selecionarChecklist} abrir={abrirConquista} roteiro={selecionarRoteiro} /> :
        <Colecoes key={secao + visita} tipo={secao} projeto={projeto} alterar={alterar} abrirRoteiro={abrirRoteiro} abrirChecklist={abrirChecklist}
          alvo={alvos[secao] ?? ''} selecionar={id => setAlvos({ ...alvos, [secao]: id })} />}
    </fieldset>
  </div></ContextoMidias.Provider>;
}
