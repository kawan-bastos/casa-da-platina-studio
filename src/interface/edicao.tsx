import { useDeferredValue, useMemo } from 'react';
import { diagnosticarProjeto, type DiagnosticoDoProjeto } from '../editorial/validacao.ts';
import { escreverJson, objeto, type ObjetoJson } from '../editorial/json.ts';
import { identificarGuia, type Projeto, type ProjetoDeGuia, type ProjetoDeLeitura } from '../editorial/projeto.ts';
import type { ProblemaDoContrato } from '../contrato-dos-guias/diagnosticos.ts';

export function tituloDoProjeto(projeto: Projeto) {
  if (projeto.tipo === 'leitura') return projeto.origem;
  const titulo = projeto.rascunho.catalogo?.titulo;
  return (typeof titulo === 'string' && titulo.trim()) || identificarGuia(projeto) || 'Guia importado';
}

const estados = {
  rascunho: 'Rascunho incompleto',
  estrutural: 'Estrutura válida',
  publicavel: 'Pronto para revisão editorial',
};

function Problema({ dados, nivel }: { dados: ProblemaDoContrato; nivel: string }) {
  return (
    <div className="diagnostico">
      <p className="rotulo-diagnostico">{nivel}</p>
      <p>{dados.mensagem}</p>
      <code>{dados.caminho}</code>
      <small>{dados.codigo}</small>
    </div>
  );
}

function Validacao({ resultado, atualizando }: { resultado: DiagnosticoDoProjeto; atualizando: boolean }) {
  return (
    <section id="validacao" className="painel-validacao" aria-labelledby="titulo-validacao">
      <h2 id="titulo-validacao">Validação</h2>
      <div aria-live="polite" aria-busy={atualizando}>
        <p className={`estado estado-${resultado.estado}`}><i aria-hidden="true" />{estados[resultado.estado]}</p>
        {resultado.pendencias.length > 0 && <ul className="pendencias">{resultado.pendencias.map((item) => <li key={item}>{item}</li>)}</ul>}
        {resultado.estrutural && <Problema dados={resultado.estrutural} nivel="Primeiro problema estrutural" />}
        {resultado.publicacao && <Problema dados={resultado.publicacao} nivel="Primeiro problema de publicação" />}
        {resultado.estado === 'publicavel' && <p>O contrato oficial aceitou os dados. Entregue os arquivos para revisão de conteúdo, fontes e mídias.</p>}
      </div>
    </section>
  );
}

const texto = (valor: unknown) => typeof valor === 'string' ? valor : '';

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

type EditorProps = {
  projeto: ProjetoDeGuia;
  podeImportar: boolean;
  ocupado: boolean;
  alterar: (projeto: ProjetoDeGuia) => void;
  importarCatalogo: () => void;
  importarMapa: () => void;
};

export function Editor({ projeto, podeImportar, ocupado, alterar, importarCatalogo, importarMapa }: EditorProps) {
  const { guia, catalogo, mapa } = projeto.rascunho;
  const ficha = objeto(guia.ficha) ? guia.ficha : undefined;
  const resumo = objeto(catalogo?.ficha) ? catalogo.ficha : undefined;
  const dadosParaValidar = useDeferredValue(projeto);
  const diagnostico = useMemo(() => diagnosticarProjeto(dadosParaValidar), [dadosParaValidar]);
  const alterarCatalogo = (novoCatalogo: ObjetoJson, novoGuia = guia) => {
    alterar({ ...projeto, rascunho: { ...projeto.rascunho, catalogo: novoCatalogo, guia: novoGuia } });
  };

  return (
    <div className="editor-grade">
      <div className="editor-corpo">
        <section id="dados-do-guia" className="secao-editor" aria-labelledby="titulo-dados">
          <h2 id="titulo-dados">Informações gerais</h2>
          <fieldset disabled={ocupado} className="campos-editor" aria-label="Informações gerais">
            <div className="linha-campos">
              <label>Identificador<input value={identificarGuia(projeto) ?? ''} placeholder="A definir pelo catálogo" readOnly /></label>
              <label>Revisão do guia<input value={texto(catalogo?.versao ?? guia.versao)} placeholder="A definir pelo catálogo"
                readOnly={!catalogo} onChange={(evento) => {
                  if (!catalogo) return;
                  const versao = evento.currentTarget.value;
                  alterarCatalogo({ ...catalogo, versao }, Object.hasOwn(guia, 'versao') ? { ...guia, versao } : guia);
                }} /></label>
            </div>
            {catalogo && <>
              <label>Nome do jogo<input value={texto(catalogo.titulo)} onChange={(evento) => alterarCatalogo({ ...catalogo, titulo: evento.currentTarget.value })} /></label>
              {resumo && <label>Resumo no catálogo<textarea value={texto(resumo.resumo)} rows={2}
                onChange={(evento) => alterarCatalogo({ ...catalogo, ficha: { ...resumo, resumo: evento.currentTarget.value } })} /></label>}
            </>}
            {ficha && <label>Descrição do guia<textarea value={texto(ficha.descricao)} rows={4}
              onChange={(evento) => alterar({ ...projeto, rascunho: { ...projeto.rascunho, guia: {
                ...guia, ficha: { ...ficha, descricao: evento.currentTarget.value },
              } } })} /></label>}
          </fieldset>
        </section>
        <section id="arquivos" className="secao-editor" aria-labelledby="titulo-arquivos">
          <h2 id="titulo-arquivos">Arquivos do guia</h2>
          <ul className="arquivos-lista">
            <li><div><strong>Ficha oficial</strong><small>{projeto.origem?.guia ?? 'Criada neste projeto'}</small></div></li>
            <li>
              <div><strong>Entrada do catálogo</strong><small>{projeto.origem?.catalogo ?? (catalogo ? 'Incluída no projeto' : 'Aguardando importação')}</small></div>
              {!catalogo && <button className="botao" type="button" onClick={importarCatalogo} disabled={!podeImportar || ocupado}>Adicionar catálogo</button>}
            </li>
            <li>
              <div><strong>Mapa</strong><small>{projeto.origem?.mapa ?? (mapa ? 'Incluído no projeto' : objeto(catalogo?.mapa) ? 'Anunciado no catálogo' : 'Opcional')}</small></div>
              {!mapa && <button className="botao" type="button" onClick={importarMapa} disabled={!podeImportar || ocupado}>Adicionar mapa</button>}
            </li>
          </ul>
        </section>
      </div>
      <Validacao resultado={diagnostico} atualizando={dadosParaValidar !== projeto} />
    </div>
  );
}
