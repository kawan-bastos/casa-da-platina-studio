import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { dimensoes, type Posicao, type Tamanho } from './cartografia.ts';
import { texto } from './editores.ts';
import { conferirObjeto, conferirTamanho, lista } from './intercambio-roteiro.ts';
import { lerSemRepeticoes, objeto, type Json, type ObjetoJson } from './json.ts';
import { enderecoDeFonte, lerYoutube } from './referencias.ts';

export type BaseRaster = Tamanho & { regiao: string; imagem: string; unidade: 'px'; sha256?: string };
export type RegistroMarcador = {
  regiao: string;
  ponto: ObjetoJson;
  estado: 'sem-posicao' | 'proposta' | 'verificada' | 'confirmado' | 'blocos';
  posicao?: Posicao;
  base?: BaseRaster;
  pesquisa?: ObjetoJson;
};
export type LoteMarcadores = { jogo: ObjetoJson; mapa: string; camadas: ObjetoJson[]; marcadores: RegistroMarcador[] };
export type CartografiaEditorial = {
  pendentes: (RegistroMarcador & { fora?: boolean })[];
  pesquisas: { identificador: string; pesquisa: ObjetoJson }[];
};

export const camposPonto = ['identificador', 'titulo', 'texto', 'camada', 'termos_busca', 'icone', 'zoomDeAparicao',
  'conquistas', 'itens', 'capitulo', 'passo', 'passosRelacionados', 'destinosNoMapa', 'spoiler'];
export const camposPesquisa = ['localizacao', 'fonteLocalizacao', 'fonteCoordenadas', 'fonteMapa', 'fonteImagem',
  'evidencias', 'observacoes', 'licenca', 'autorizacao', 'imagens', 'videos'];
export const referenciaImagem = (ref: unknown) => ehMidiaDeGuiaOficial(ref) ||
  typeof ref === 'string' && /^studio:[0-9a-f]{32}$/.test(ref);

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

function conferirPesquisa(valor: Json, caminho: string) {
  const pesquisa = conferirObjeto(valor, camposPesquisa, caminho);
  for (const [campo, dado] of Object.entries(pesquisa)) {
    if (campo === 'imagens') exigir(Array.isArray(dado) && dado.every(referenciaImagem), caminho + ' · Imagens inválidas.');
    else if (campo === 'videos') {
      exigir(Array.isArray(dado) && dado.every(ehTexto), caminho + ' · Vídeos inválidos.');
      dado.forEach(lerYoutube);
    } else if (campo.startsWith('fonte')) exigir(enderecoDeFonte(dado), caminho + ' · Use uma fonte HTTPS.');
    else exigir(ehTexto(dado), caminho + ' · Confira ' + campo + '.');
  }
  return pesquisa;
}

export function conferirPonto(valor: Json, caminho: string) {
  const ponto = conferirObjeto(valor, camposPonto, caminho);
  exigir(ehIdentificador(ponto.identificador) && ehTexto(ponto.titulo) && ehTexto(ponto.texto)
    && ehIdentificador(ponto.camada), caminho + ' · Informe ID, título, descrição e camada.');
  for (const campo of ['conquistas', 'itens', 'destinosNoMapa']) {
    const refs = ponto[campo];
    if (refs === undefined && campo === 'destinosNoMapa') continue;
    exigir(Array.isArray(refs) && refs.every(ehIdentificador) && new Set(refs).size === refs.length,
      caminho + ' · Informe uma lista de IDs distintos em ' + campo + '.');
  }
  for (const campo of ['capitulo', 'passo']) {
    exigir(ponto[campo] === undefined || ehIdentificador(ponto[campo]), caminho + ' · ID inválido em ' + campo + '.');
  }
  exigir(ponto.capitulo || ponto.passo === undefined && ponto.passosRelacionados === undefined,
    caminho + ' · Informe o capítulo principal.');
  const etapas = lista(ponto.passosRelacionados, ['capitulo', 'passo'], caminho + ' · Etapa');
  const usadas = new Set([ponto.capitulo + '/' + ponto.passo]);
  for (const ref of etapas) {
    const chave = ref.capitulo + '/' + ref.passo;
    exigir(ehIdentificador(ref.capitulo) && ehIdentificador(ref.passo) && !usadas.has(chave),
      caminho + ' · Etapa inválida ou repetida.');
    usadas.add(chave);
  }
  if (ponto.spoiler !== null) {
    const spoiler = conferirObjeto(ponto.spoiler, ['revelar_na_etapa', 'texto'], caminho + ' · Spoiler');
    exigir(ehIdentificador(spoiler.revelar_na_etapa) && ehTexto(spoiler.texto), caminho + ' · Spoiler incompleto.');
  }
  exigir(ponto.termos_busca === undefined || typeof ponto.termos_busca === 'string', caminho + ' · Termos inválidos.');
  exigir(ponto.icone === undefined || referenciaImagem(ponto.icone), caminho + ' · Ícone inválido.');
  const zoom = ponto.zoomDeAparicao;
  exigir(zoom === undefined || typeof zoom === 'number' && zoom >= 0 && zoom <= 7, caminho + ' · Use zoom de 0 a 7.');
  return ponto;
}

function conferirRegistro(valor: Json, caminho: string, interno = false) {
  const r = conferirObjeto(valor, ['regiao', 'ponto', 'estado', 'posicao', 'base', 'pesquisa', ...(interno ? ['fora'] : [])], caminho);
  exigir(ehIdentificador(r.regiao), caminho + ' · Informe o ID da região.');
  conferirPonto(r.ponto, caminho);
  if (r.pesquisa !== undefined) conferirPesquisa(r.pesquisa, caminho);
  if (r.base !== undefined) {
    const b = conferirObjeto(r.base, ['regiao', 'imagem', 'unidade', 'largura', 'altura', 'sha256'], caminho + ' · Base');
    exigir(b.unidade === 'px' && ehIdentificador(b.regiao) && referenciaImagem(b.imagem)
      && dimensoes(b.largura, b.altura) && (b.sha256 === undefined || typeof b.sha256 === 'string' && /^[0-9a-f]{64}$/.test(b.sha256)),
      caminho + ' · Confira a referência da imagem, dimensões, unidade px e SHA-256 opcional.');
  }
  if (r.estado === 'sem-posicao' || r.estado === 'blocos') {
    exigir(r.posicao === undefined && (r.estado !== 'blocos' || !r.base), caminho + ' · Omita a posição.');
  } else {
    exigir(['proposta', 'verificada', 'confirmado'].includes(texto(r.estado)), caminho + ' · Estado inválido.');
    const posicao = conferirObjeto(r.posicao, ['x', 'y'], caminho + ' · Posição');
    exigir(Number.isFinite(posicao.x) && Number.isFinite(posicao.y), caminho + ' · Use dois números finitos em pixels.');
    if (r.estado !== 'proposta') exigir(r.base, caminho + ' · Identifique a imagem base.');
    if (r.estado === 'verificada') exigir(objeto(r.pesquisa) && r.pesquisa.fonteCoordenadas, caminho + ' · Indique a fonte das coordenadas.');
  }
  if (interno) exigir(!['blocos', 'confirmado'].includes(texto(r.estado)) && (r.fora === undefined || typeof r.fora === 'boolean'),
    caminho + ' · Estado editorial inválido.');
  return r as unknown as RegistroMarcador;
}

export function lerMarcadores(conteudo: string): LoteMarcadores {
  conferirTamanho(conteudo);
  const raiz = conferirObjeto(lerSemRepeticoes(conteudo), ['formato', 'versao', 'jogo', 'mapa', 'camadas', 'marcadores'], 'Arquivo');
  exigir(raiz.formato === 'marcadores' && raiz.versao === 1, 'Use o formato marcadores, versão 1.');
  const jogo = conferirObjeto(raiz.jogo, ['id', 'titulo'], 'Jogo');
  exigir(ehIdentificador(jogo.id) && (jogo.titulo === undefined || ehTexto(jogo.titulo)) && ehIdentificador(raiz.mapa),
    'Confira os IDs do jogo e do mapa.');
  const camadas = lista(raiz.camadas, ['identificador', 'titulo', 'icone'], 'Camada');
  const usadas = new Set<Json>();
  for (const c of camadas) {
    exigir(ehIdentificador(c.identificador) && !usadas.has(c.identificador) && ehTexto(c.titulo)
      && (c.icone === undefined || referenciaImagem(c.icone)), 'Camada inválida ou repetida.');
    usadas.add(c.identificador);
  }
  exigir(Array.isArray(raiz.marcadores) && raiz.marcadores.length, 'Inclua pelo menos um marcador.');
  const marcadores = raiz.marcadores.map((r, i) => conferirRegistro(r, 'Marcador ' + (i + 1)));
  return { jogo, mapa: raiz.mapa, camadas, marcadores };
}

export function cartografiaValida(valor: Json | undefined) {
  if (valor === undefined) return true;
  if (!objeto(valor) || !Array.isArray(valor.pendentes) || !Array.isArray(valor.pesquisas)) return false;
  try {
    conferirObjeto(valor, ['pendentes', 'pesquisas'], 'Cartografia editorial');
    const pendentes = valor.pendentes.map(r => conferirRegistro(r, 'Fila', true).ponto.identificador);
    const pesquisas = lista(valor.pesquisas, ['identificador', 'pesquisa'], 'Pesquisa');
    for (const r of pesquisas) conferirPesquisa(r.pesquisa, 'Pesquisa');
    return new Set(pendentes).size === pendentes.length && pesquisas.every(r => ehIdentificador(r.identificador))
      && new Set(pesquisas.map(r => r.identificador)).size === pesquisas.length;
  } catch { return false; }
}

