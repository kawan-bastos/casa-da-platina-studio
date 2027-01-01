import { conferencias, criterios } from './conferencia.ts';
import { fichaDe, ids, itens, nome, objetoOuVazio, texto } from './editores.ts';
import { escreverJson } from './json.ts';
import { revisaoDoContrato, type ProjetoDeGuia } from './projeto.ts';
import { diagnosticarProjeto, type DiagnosticoDoProjeto } from './validacao.ts';

export const versaoStudio = '0.15.0-beta.1';

export function inventario(resultado: DiagnosticoDoProjeto) {
  const { catalogo, mapa } = resultado.dados;
  const id = texto(catalogo?.id);
  if (!id) return [];
  return [
    'conteudo/guia-' + id + '.json',
    'entrada-catalogo.json',
    ...(mapa ? ['conteudo/mapa-' + id + '.json'] : []),
    ...resultado.midias.arquivos.map(a => a.caminho),
    'relatorio-de-exportacao.md',
  ];
}

function seguro(valor: string) {
  return valor.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/(?:https?:\/\/|file:|[a-z]:[\\/]|\\\\|\/(?:home|Users|tmp)\/|\b(?:token|senha|password|api_key)=)\S+/gi, '[omitido]')
    .replace(/[\\`*_[\]<>#|~]/g, '\\$&');
}

function relatorio(projeto: ProjetoDeGuia, resultado: DiagnosticoDoProjeto, data: Date) {
  const { catalogo } = resultado.dados;
  const ficha = fichaDe(resultado.dados);
  const capitulos = itens(ficha.capitulos);
  const listas = itens(ficha.listas);
  const revisao = texto(catalogo?.versao);
  const mapa = texto(objetoOuVazio(catalogo?.mapa).versao);
  const avisos = resultado.diagnosticos.filter(d => d.nivel === 'Aviso');
  const linhas = [
    '# Relatório de exportação',
    '',
    'Guia de ' + seguro(texto(catalogo?.titulo)) + ' · ' + texto(catalogo?.id),
    '',
    'Exportado em ' + data.toISOString() + ' (UTC) pelo Casa da Platina Studio ' + versaoStudio + '.',
    '',
    'Contrato ' + revisaoDoContrato + ' · Projeto no formato ' + projeto.versaoProjeto + '.',
    '',
    'Revisão do guia ' + revisao + (mapa ? ' · Mapa ' + mapa : '') + '.',
    'Esquemas de distribuição previstos para o Pages · Catálogo 1, guia 2' + (mapa ? ', mapa 2' : '') + '.',
    '',
    '## Conteúdo',
    '',
    '- Plataformas · ' + ids(catalogo?.plataformas).map(seguro).join(', '),
    ...itens(ficha.edicoes).map(e => '- Edição ' + seguro(nome(e)) + ' (' + texto(e.id) + ') · ' + texto(e.plataforma)),
    '- Conquistas · ' + itens(ficha.conquistas).length,
    '- Capítulos · ' + capitulos.length + ' · Etapas · ' + capitulos.reduce((n, c) => n + itens(c.passos).length, 0),
    '- Listas · ' + listas.length + ' · Itens · ' + listas.reduce((n, l) => n + itens(l.itens).length, 0),
    ...(projeto.cartografia?.pendentes.length ? ['- Marcadores pendentes deixados fora pelo autor · ' + projeto.cartografia.pendentes.length] : []),
    '',
    '## Validação e compatibilidade',
    '',
    'O contrato aceitou a entrada, a ficha' + (mapa ? ', o mapa' : '') + ' e o conjunto preparado para revisão editorial.',
    resultado.compatibilidade,
    'O mantenedor confere o catálogo completo, a base oficial, as mídias, os direitos de uso e a aprovação editorial.',
    '',
    '### Alterações',
    '',
    ...(projeto.original ? [
      'Base importada · Guia ' + texto(projeto.original.catalogo?.versao)
        + (projeto.original.mapa ? ' · Mapa ' + texto(objetoOuVazio(projeto.original.catalogo?.mapa).versao) : ''),
      '',
      ...resultado.alteracoes.map(a => '- ' + a.grupo + ' · ' + a.tipo + ' · ' + seguro(a.nome)),
      ...(resultado.alteracoes.length ? [] : ['Sem alterações identificadas no conteúdo.']),
    ] : ['Primeira contribuição deste projeto.']),
    '',
    '### Avisos',
    '',
    ...avisos.map(d => '- ' + d.mensagem),
    ...(avisos.length ? [] : ['Sem avisos locais.']),
    '',
    '## Conferências declaradas pelo autor',
    '',
    ...criterios.map(c => '- ' + conferencias[c] + ' · ' + (projeto.revisaoEditorial?.includes(c) ? 'Registrada' : 'Pendente')),
    '',
    '## Mídias',
    '',
    'Arquivos locais incluídos · ' + resultado.midias.arquivos.length + '.',
    'Referências externas · ' + resultado.midias.usadas.filter(m => !m.local).length + '.',
    ...resultado.midias.arquivos.map(a => '- ' + seguro(a.caminho)),
    ...resultado.midias.usadas.filter(m => !m.local).map(m => {
      const origem = m.video ? 'YouTube' : new URL(m.referencia).hostname;
      const estado = m.video ? 'Vídeo' : m.importada ? 'Importada' : 'Disponibilidade declarada pelo autor';
      return '- ' + origem + ' · ' + seguro(m.video ? m.referencia : m.nome) + ' · ' + estado + ' · ' + m.usos.length + ' usos';
    }),
    ...(resultado.midias.arquivos.length ? ['Os endereços das novas imagens dependem da publicação oficial.'] : []),
    '',
    '## Inventário',
    '',
    ...inventario(resultado).map(caminho => '- ' + seguro(caminho)),
    '',
    'Incorpore a entrada separada à lista de guias de conteudo/catalogo-dos-guias.json após a revisão.',
    '',
  ];
  return linhas.join('\n');
}

export function prepararContribuicao(projeto: ProjetoDeGuia, data = new Date()) {
  // A sessão substitui os objetos editados. Toda a operação usa a mesma versão em memória.
  const resultado = diagnosticarProjeto(projeto);
  const { guia, catalogo, mapa } = resultado.dados;
  if (resultado.estado !== 'publicavel' || !catalogo) {
    throw new Error(resultado.diagnosticos.find(d => d.nivel === 'Erro')?.mensagem ?? 'Confira a validação antes de exportar.');
  }
  return {
    id: texto(catalogo.id),
    guia: escreverJson(guia, 2),
    catalogo: escreverJson(catalogo, 2),
    mapa: mapa && escreverJson(mapa, 2),
    midias: resultado.midias.arquivos.map(({ nome, dados }) => ({ nome, dados })),
    relatorio: relatorio(projeto, resultado, data),
  };
}

export type Contribuicao = ReturnType<typeof prepararContribuicao>;
