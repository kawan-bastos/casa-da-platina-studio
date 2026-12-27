import { useDeferredValue, useMemo, useState } from 'react';
import { diagnosticarProjeto, type DiagnosticoDoProjeto } from '../editorial/validacao.ts';
import { escreverJson } from '../editorial/json.ts';
import type { ProjetoDeGuia, ProjetoDeLeitura } from '../editorial/projeto.ts';
import type { ProblemaDoContrato } from '../contrato-dos-guias/diagnosticos.ts';

import { registros, texto, type Secao } from '../editorial/editores.ts';
import { Geral } from './geral.tsx';
import { Colecoes } from './colecoes.tsx';

export const secoes = {
  geral: 'Informações gerais',
  edicoes: 'Plataformas e edições',
  expansoes: 'Expansões',
  conquistas: 'Conquistas',
};

const estados = {
  rascunho: 'Rascunho incompleto',
  estrutural: 'Estrutura válida',
  publicavel: 'Pronto para revisão editorial',
};

function Problema({ dados, nivel, ir }: { dados: ProblemaDoContrato; nivel: string; ir: (caminho: string) => void }) {
  return (
    <div className="diagnostico">
      <p className="rotulo-diagnostico">{nivel}</p>
      <p>{dados.mensagem}</p>
      <code>{dados.caminho}</code>
      <small>{dados.codigo === 'identidade_alterada' ? 'Alteração incompatível' : dados.codigo === 'referencia_invalida' ? 'Referência inválida' : dados.codigo === 'regra_editorial' ? 'Pendência editorial' : dados.codigo}</small>
      {/^\/(catalogo|ficha\/(edicoes|expansoes|conquistas|descricao|capa|arte|sobrePlatina|informacoes))/.test(dados.caminho) &&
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

  function ir(caminho: string) {
    const [, , campo, indice, propriedade] = caminho.split('/');
    const destino = campo === 'edicoes' || campo === 'expansoes' || campo === 'conquistas' ? campo : 'geral';
    if (destino !== 'geral') {
      const item = registros(projeto.rascunho, destino)[Number(indice)];
      setAlvos({ ...alvos, [destino]: texto(item?.id) });
    }
    navegar(destino);
    setVisita(visita + 1);
    requestAnimationFrame(() => {
      const chave = destino === 'geral' ? campo : propriedade;
      const painel = document.querySelector<HTMLElement>('.propriedades, .campos-editor');
      const campoAlvo = painel?.querySelector<HTMLElement>('[data-campo="' + chave + '"]');
      const alvo = campoAlvo ?? painel;
      if (alvo instanceof HTMLDetailsElement) alvo.open = true;
      alvo?.scrollIntoView({ block: 'start' });
      alvo?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
    });
  }

  return <div className="editor">
    <div className="cabecalho-lista">
      <h2>{secoes[secao]}</h2>
      <Validacao resultado={diagnostico} atualizando={dadosParaValidar !== projeto} ir={ir} />
    </div>
    <fieldset className="area-editor" disabled={ocupado} aria-label={secoes[secao]}>
      {secao === 'geral' ? <Geral {...props} /> :
        <Colecoes key={secao + visita} tipo={secao} projeto={projeto} alterar={alterar}
          alvo={alvos[secao] ?? ''} selecionar={id => setAlvos({ ...alvos, [secao]: id })} />}
    </fieldset>
  </div>;
}
