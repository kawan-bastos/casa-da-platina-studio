import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehIdentificador, ehTexto, ehVideoDoGuia, temTextos } from '../validacao-do-guia-online.ts';
import { itens, texto } from './editores.ts';
import { escreverJson, lerSemRepeticoes, objeto, type Json, type ObjetoJson } from './json.ts';
import { enderecoDeFonte } from './referencias.ts';

export const camposCapitulo = ['titulo', 'local', 'aviso', 'expansao', 'listas'];
export const camposEtapa = ['titulo', 'onde', 'instrucoes', 'conferir', 'aviso', 'itens', 'foto', 'video'];
export const camposFoto = ['imagem', 'descricao'];
export const camposVideo = ['video', 'titulo', 'canal', 'inicio', 'fim', 'resumo'];
export const camposFonte = ['titulo', 'endereco', 'provedor'];

export type LoteRoteiro = {
  jogo: ObjetoJson;
  capitulos: ObjetoJson[];
  conquistas: ObjetoJson[];
  marcadores: ObjetoJson[];
  fontes: ObjetoJson[];
};

export function conferirObjeto(valor: Json, campos: string[], caminho: string) {
  if (!objeto(valor)) throw new Error(caminho + ' deve ser um objeto.');
  for (const campo of Object.keys(valor)) {
    if (!campos.includes(campo)) throw new Error(caminho + ' · Campo desconhecido · ' + campo);
  }
  return valor;
}

export function lista(valor: Json | undefined, campos: string[], caminho: string) {
  if (valor === undefined) return [];
  if (!Array.isArray(valor)) throw new Error(caminho + ' deve ser uma lista.');
  return valor.map((item, i) => conferirObjeto(item, campos, caminho + ' ' + (i + 1)));
}

export function conferirTamanho(conteudo: string) {
  if (new TextEncoder().encode(conteudo).length > 16 * 1024 * 1024) {
    throw new Error('Limite de 16 MiB. Divida o conteúdo em arquivos menores.');
  }
}

export function lerRoteiro(conteudo: string): LoteRoteiro {
  conferirTamanho(conteudo);
  const raiz = conferirObjeto(lerSemRepeticoes(conteudo),
    ['formato', 'versao', 'jogo', 'capitulos', 'conquistas', 'marcadores', 'fontes'], 'Arquivo');
  if (raiz.formato !== 'roteiro' || raiz.versao !== 1) throw new Error('Use o formato roteiro, versão 1.');
  const jogo = conferirObjeto(raiz.jogo, ['id', 'titulo'], 'Jogo');
  if (!ehIdentificador(jogo.id) || jogo.titulo !== undefined && !ehTexto(jogo.titulo)) {
    throw new Error('Informe o ID do jogo e, se disponível, seu título.');
  }
  const capitulos = lista(raiz.capitulos, ['id', 'legado', ...camposCapitulo, 'passos'], 'Capítulo');
  if (!capitulos.length) throw new Error('Inclua pelo menos um capítulo.');
  for (const [i, c] of capitulos.entries()) {
    const caminho = 'Capítulo ' + (i + 1);
    const passos = lista(c.passos, ['id', 'legado', ...camposEtapa], caminho + ' · Etapa');
    for (const [j, passo] of passos.entries()) {
      const etapa = caminho + ' · Etapa ' + (j + 1);
      if (passo.foto !== undefined) conferirObjeto(passo.foto, camposFoto, etapa + ' · Foto');
      if (passo.video !== undefined) conferirObjeto(passo.video, camposVideo, etapa + ' · Vídeo');
    }
  }
  const conquistas = lista(raiz.conquistas, ['id', 'capitulo', 'passos'], 'Conquista');
  const marcadores = lista(raiz.marcadores, ['identificador', 'regiao', 'capitulo', 'passo'], 'Marcador');
  const fontes = lista(raiz.fontes, camposFonte, 'Fonte');
  for (const [i, f] of fontes.entries()) {
    if (!ehTexto(f.titulo) || !enderecoDeFonte(f.endereco) || f.provedor !== undefined && !ehTexto(f.provedor)) {
      throw new Error('Fonte ' + (i + 1) + ' · Informe título, endereço HTTPS válido e provedor opcional.');
    }
  }
  return { jogo, capitulos, conquistas, marcadores, fontes };
}

export function listaDeIds(valor: Json | undefined) {
  return Array.isArray(valor) && valor.length > 0 && valor.every(ehIdentificador) && new Set(valor).size === valor.length;
}

export function problemasDoRegistro(item: ObjetoJson, etapa: boolean, imagensLocais?: Set<string>) {
  const erros: string[] = [];
  const local = etapa ? 'onde' : 'local';
  for (const campo of ['titulo', local, ...(etapa ? ['conferir'] : [])]) {
    if (!ehTexto(item[campo])) erros.push('Preencha ' + campo + '.');
  }
  if (item.aviso !== undefined && !ehTexto(item.aviso)) erros.push('Aviso vazio.');
  const campo = etapa ? 'itens' : 'listas';
  if (item[campo] !== undefined && !listaDeIds(item[campo])) erros.push('Use IDs distintos em ' + campo + '.');
  if (!etapa) {
    if (item.expansao !== undefined && !ehIdentificador(item.expansao)) erros.push('ID de expansão inválido.');
    return erros;
  }
  if (!temTextos(item.instrucoes)) erros.push('Informe as instruções em ordem.');
  if (item.foto !== undefined && (!objeto(item.foto) ||
    !ehMidiaDeGuiaOficial(item.foto.imagem) && !imagensLocais?.has(texto(item.foto.imagem)) || !ehTexto(item.foto.descricao))) {
    erros.push('Foto inválida. Confira o endereço oficial e a descrição.');
  }
  if (item.video !== undefined && (!ehVideoDoGuia(item.video) || !objeto(item.video) ||
    item.video.resumo !== undefined && !ehTexto(item.video.resumo))) {
    erros.push('Vídeo inválido. Confira ID, título, canal, início, fim e resumo.');
  }
  return erros;
}

export function escreverIntercambio(dados: ObjetoJson) {
  const conteudo = escreverJson(dados, 2);
  conferirTamanho(conteudo);
  return conteudo;
}

export function identidade(item: ObjetoJson) {
  return texto(item.id) || 'Legado ' + item.legado;
}

export function contarEtapas(lote: LoteRoteiro) {
  return lote.capitulos.reduce((total, c) => total + itens(c.passos).length, 0);
}
