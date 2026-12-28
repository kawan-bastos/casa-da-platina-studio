import { problema } from '../contrato-dos-guias/diagnosticos.ts';
import { projetarMidias } from './biblioteca.ts';
import { ehIdentificador, ehVersao } from '../validacao-do-guia-online.ts';
import { escreverJson, lerJson, objeto, type ObjetoJson } from './json.ts';
import { identificarGuia, type DadosDoGuia, type Projeto, type ProjetoDeGuia } from './projeto.ts';

export function conferirEnvelope(fonte: ObjetoJson, tipo: 'guia' | 'mapa', id?: string, versao?: string) {
  const caminho = `/${tipo}`;
  const pacote = fonte.versao_esquema !== undefined;
  if (pacote && fonte.versao_esquema !== 2) {
    return problema(caminho + '/versao_esquema', 'versao_invalida', 'O pacote da ficha genérica usa o esquema 2.');
  }
  if ((pacote || fonte.id !== undefined) && (!ehIdentificador(fonte.id) || id !== undefined && fonte.id !== id)) {
    return problema(caminho + '/id', 'identidade_alterada', 'O ID do arquivo precisa ser válido e coincidir com o catálogo quando fornecido.');
  }
  if ((pacote || fonte.versao !== undefined) && (!ehVersao(fonte.versao) || versao !== undefined && fonte.versao !== versao)) {
    return problema(caminho + '/versao', 'versao_invalida', 'A versão do arquivo precisa ser válida e coincidir com a anunciada no catálogo.');
  }
}

export function conferirEnvelopes(dados: DadosDoGuia) {
  const { catalogo, guia, mapa } = dados;
  const id = ehIdentificador(catalogo?.id) ? catalogo.id : ehIdentificador(guia.id) ? guia.id : undefined;
  return conferirEnvelope(guia, 'guia', id, ehVersao(catalogo?.versao) ? catalogo.versao : undefined)
    ?? (mapa && conferirEnvelope(mapa, 'mapa', id, objeto(catalogo?.mapa) && ehVersao(catalogo.mapa.versao)
      ? catalogo.mapa.versao : undefined));
}

function entradaGenerica(valor: unknown): valor is ObjetoJson & { id: string } {
  return objeto(valor) && ehIdentificador(valor.id) && objeto(valor.ficha) && valor.ficha.formato === 1;
}

export function lerCatalogoImportado(texto: string) {
  const dados = lerJson(texto);
  if (entradaGenerica(dados)) return [dados];
  if (objeto(dados) && dados.versao_esquema === 1 && Array.isArray(dados.guias)) {
    const entradas = dados.guias.filter(entradaGenerica);
    if (new Set(entradas.map(({ id }) => id)).size !== entradas.length) throw new Error('O catálogo contém IDs de guia repetidos.');
    if (entradas.length) return entradas;
  }
  throw new Error('O arquivo precisa conter uma entrada de ficha genérica ou um catálogo de esquema 1 com fichas genéricas.');
}

export function adicionarCatalogo(projeto: ProjetoDeGuia, entrada: ObjetoJson, nome: string): ProjetoDeGuia {
  if (projeto.rascunho.catalogo) throw new Error('Este projeto já tem uma entrada de catálogo.');
  if (!entradaGenerica(entrada)) throw new Error('Escolha uma entrada de ficha genérica.');
  const rascunho = { ...projeto.rascunho, catalogo: entrada };
  const falha = conferirEnvelopes(rascunho);
  if (falha) throw new Error(falha.mensagem);
  return {
    ...projeto,
    rascunho,
    ...(projeto.original && { original: { ...projeto.original, catalogo: entrada } }),
    ...(projeto.origem && { origem: { ...projeto.origem, catalogo: nome } }),
  };
}

export function adicionarMapa(projeto: ProjetoDeGuia, texto: string, nome: string): ProjetoDeGuia {
  if (projeto.rascunho.mapa) throw new Error('Este projeto já tem um mapa.');
  const mapa = lerJson(texto);
  if (!objeto(mapa) || !Object.hasOwn(mapa, 'mapa') || Object.hasOwn(mapa, 'ficha') || Object.hasOwn(mapa, 'manifesto')) {
    throw new Error('Selecione um arquivo que contenha um mapa oficial.');
  }
  const rascunho = { ...projeto.rascunho, mapa };
  const falha = conferirEnvelopes(rascunho);
  if (falha) throw new Error(falha.mensagem);
  return {
    ...projeto,
    rascunho,
    ...(projeto.original && { original: { ...projeto.original, mapa } }),
    ...(projeto.origem && { origem: { ...projeto.origem, mapa: nome } }),
  };
}

export function fonteEditorial(fonte: ObjetoJson) {
  if (fonte.versao_esquema !== 2) return fonte;
  const copia = { ...fonte };
  delete copia.versao_esquema;
  delete copia.id;
  delete copia.versao;
  return copia;
}

export type ArquivosExportados = { id?: string; guia?: string; catalogo?: string; mapa?: string; original?: string };

export function prepararExportacao(projeto: Projeto): ArquivosExportados {
  if (projeto.tipo === 'leitura') return { original: escreverJson(projeto.original, 2) };
  const { guia, catalogo, mapa } = projetarMidias(projeto);
  return {
    id: identificarGuia(projeto),
    guia: escreverJson(guia, 2),
    catalogo: catalogo && escreverJson(catalogo, 2),
    mapa: mapa && escreverJson(mapa, 2),
  };
}
