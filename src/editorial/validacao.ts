import { lerEntradaDoCatalogo } from '../contrato-dos-guias/catalogo.ts';
import { pendenciasDeMidia, projetarMidias } from './biblioteca.ts';
import { problema, type ProblemaDoContrato } from '../contrato-dos-guias/diagnosticos.ts';
import { validarFichaOficial } from '../contrato-dos-guias/ficha.ts';
import { validarMapaOficial } from '../contrato-dos-guias/mapa.ts';
import { empacotarConteudoOficial, validarPublicacaoDeGuia, type PublicacaoDeGuia } from '../contrato-dos-guias/publicacao.ts';
import { conferirRevisaoDeGuia } from '../contrato-dos-guias/revisao.ts';
import { conferirEnvelopes } from './intercambio.ts';
import { jsonEquivalente, objeto, type Json } from './json.ts';
import type { DadosDoGuia, ProjetoDeGuia } from './projeto.ts';

function lerEstrutura(dados: DadosDoGuia) {
  const entrada = lerEntradaDoCatalogo(dados.catalogo);
  const ficha = validarFichaOficial(dados.guia);
  const mapa = dados.mapa && validarMapaOficial(dados.mapa);
  const diagnostico = conferirEnvelopes(dados)
    ?? (!ficha.valido ? ficha.problema : undefined)
    ?? (mapa && !mapa.valido ? mapa.problema : undefined)
    ?? (!entrada?.ficha && dados.catalogo ? problema('/catalogo', 'campo_invalido', 'Complete os campos exigidos na entrada do catálogo.') : undefined);
  const completo = !diagnostico && entrada?.ficha && ficha.valido && (!entrada.mapa || mapa?.valido);
  const publicacao: PublicacaoDeGuia | undefined = completo
    ? { entrada, ficha: ficha.dados, mapa: mapa?.valido ? mapa.dados : undefined } : undefined;
  return { diagnostico, publicacao };
}

function conferirReferencia(atual: PublicacaoDeGuia, rascunho: DadosDoGuia, original: DadosDoGuia) {
  const { publicacao: anterior, diagnostico } = lerEstrutura(original);
  if (!anterior) return diagnostico ?? problema('/referencia', 'referencia_invalida', 'A revisão importada está incompleta para a comparação.');
  const identidade = conferirRevisaoDeGuia(atual, anterior);
  if (identidade) return identidade;
  const guiaMudou = !jsonEquivalente(
    empacotarConteudoOficial(rascunho.guia, anterior.entrada.id, anterior.entrada.versao) as Json,
    empacotarConteudoOficial(original.guia, anterior.entrada.id, anterior.entrada.versao) as Json,
  );
  if (guiaMudou && atual.entrada.versao === anterior.entrada.versao) {
    return problema('/catalogo/versao', 'versao_invalida', 'Incremente a versão do guia após alterar seu conteúdo.');
  }
  const versaoDoMapa = anterior.entrada.mapa?.versao;
  if (versaoDoMapa && versaoDoMapa === atual.entrada.mapa?.versao && rascunho.mapa && original.mapa
    && !jsonEquivalente(
      empacotarConteudoOficial(rascunho.mapa, anterior.entrada.id, versaoDoMapa) as Json,
      empacotarConteudoOficial(original.mapa, anterior.entrada.id, versaoDoMapa) as Json,
    )) {
    return problema('/catalogo/mapa/versao', 'versao_invalida', 'Incremente a versão do mapa após alterar seu conteúdo.');
  }
}

export type DiagnosticoDoProjeto = {
  estado: 'rascunho' | 'invalido' | 'estrutural' | 'publicavel';
  pendencias: string[];
  estrutural?: ProblemaDoContrato;
  publicacao?: ProblemaDoContrato;
};

function estruturaInvalida(dados: DadosDoGuia, erro?: ProblemaDoContrato) {
  if (!erro) return false;
  if (erro.codigo !== 'campo_invalido') return true;
  if (erro.caminho === '/catalogo') return false;
  const valor = erro.caminho.split('/').slice(1).reduce<unknown>((atual, campo) => {
    if (Array.isArray(atual)) return atual[Number(campo)];
    return objeto(atual) ? atual[campo] : undefined;
  }, erro.caminho.startsWith('/mapa') ? dados.mapa : dados.guia);
  if (valor === undefined || typeof valor === 'string' && !valor.trim()) return false;
  if (Array.isArray(valor)) return valor.length > 0 && !valor.some(v => typeof v === 'string' && !v.trim());
  return true;
}

export function diagnosticarProjeto(projeto: ProjetoDeGuia): DiagnosticoDoProjeto {
  const { original } = projeto;
  const rascunho = projetarMidias(projeto);
  const { catalogo, guia, mapa } = rascunho;
  const pendencias = pendenciasDeMidia(projeto);
  if (!catalogo) pendencias.push('Importe a entrada do catálogo para obter título, estimativas e dados editoriais.');
  if (objeto(catalogo?.mapa) && !mapa) pendencias.push('O catálogo anuncia um mapa. Importe o arquivo correspondente.');
  if (mapa && catalogo && catalogo.mapa === undefined) pendencias.push('O mapa foi importado, mas não é anunciado no catálogo.');

  const estrutura = lerEstrutura(rascunho);
  if (!estrutura.publicacao) {
    const estado = estruturaInvalida(rascunho, estrutura.diagnostico) ? 'invalido' : 'rascunho';
    return { estado, pendencias, estrutural: estrutura.diagnostico };
  }
  const validacao = validarPublicacaoDeGuia(catalogo, guia, mapa);
  const publicacao = validacao.valido
    ? original && conferirReferencia(validacao.dados, rascunho, original)
    : validacao.problema;
  return { estado: publicacao ? 'estrutural' : 'publicavel', pendencias, publicacao };
}
