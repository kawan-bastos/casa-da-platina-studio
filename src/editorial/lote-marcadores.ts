import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { arquivoDaImagem, type ImagemLocal } from './biblioteca.ts';
import { dentro } from './cartografia.ts';
import { limiteDePixels } from './dimensoes-imagem.ts';
import { manterChave } from './preparacao.ts';
import { aplica, fichaDe, ids, indexarIds, itens, objetoOuVazio, texto } from './editores.ts';
import { camposPonto, conferirPonto, type BaseRaster, type LoteMarcadores, type RegistroMarcador } from './intercambio-marcadores.ts';
import { type Json, type ObjetoJson } from './json.ts';
import { avancada, alterarMapa, idMapa, indexarMapa, mapaDe, pontosDe, tamanhoRegiao } from './mapas.ts';
import { identificarGuia, type ProjetoDeGuia } from './projeto.ts';

const hashes = new WeakMap<ImagemLocal, Promise<string>>();
const calculados = new WeakMap<ImagemLocal, string>();
async function hash(local: ImagemLocal) {
  const bytes = await arquivoDaImagem(local).arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function baseRaster(regiao: ObjetoJson): BaseRaster | undefined {
  const tamanho = tamanhoRegiao(regiao);
  const imagem = texto(regiao.imagem);
  if (tamanho && imagem && !avancada(regiao) && tamanho.largura * tamanho.altura <= limiteDePixels) {
    return { ...tamanho, imagem, regiao: idMapa(regiao), unidade: 'px' };
  }
}

export async function identificarBases(p: ProjetoDeGuia) {
  const bases = new Map<string, BaseRaster>();
  const locais = new Map(p.biblioteca?.flatMap(m => 'dados' in m ? [[m.referencia, m] as const] : []));
  for (const regiao of itens(mapaDe(p).regioes)) {
    const base = baseRaster(regiao);
    if (!base) continue;
    const local = locais.get(base.imagem);
    if (local) {
      const calculo = hashes.get(local) ?? hash(local);
      hashes.set(local, calculo);
      base.sha256 = await calculo;
      calculados.set(local, base.sha256);
    }
    bases.set(base.regiao, base);
  }
  return bases;
}

export function correspondeBase(origem?: BaseRaster, atual?: BaseRaster) {
  return !!origem && !!atual && origem.regiao === atual.regiao && origem.imagem === atual.imagem
    && origem.largura === atual.largura && origem.altura === atual.altura
    && (!origem.sha256 || origem.sha256 === atual.sha256);
}

export function indexarMarcadores(p: ProjetoDeGuia, indice = indexarMapa(p)) {
  const regioes = indexarIds(indice.regioes, idMapa);
  const locais = new Map(p.biblioteca?.flatMap(m => 'dados' in m ? [[m.referencia, m] as const] : []));
  const originais = objetoOuVazio(p.original?.mapa?.mapa);
  const reservados = new Set(pontosDe(originais).map(idMapa));
  const camadasOriginais = new Set(itens(originais.camadas).map(idMapa));
  const anteriores = new Map(indice.pontos.map(({ ponto, regiao }) => [idMapa(ponto), regiao]));
  const pendentes = new Map(p.cartografia?.pendentes.map(r => [idMapa(r.ponto), r]));
  const pesquisas = new Map(p.cartografia?.pesquisas.map(r => [r.identificador, r.pesquisa]));
  const midia = (ref: Json) => ehMidiaDeGuiaOficial(ref) || locais.has(texto(ref));
  const edicoes = itens(fichaDe(p.rascunho).edicoes);
  const listaDoItem = new Map(indice.objetivos.map(({ lista, item }) => [item, lista]));
  return { p, indice, regioes, reservados, anteriores, pendentes, pesquisas, midia, edicoes, listaDoItem, locais, camadasOriginais };
}

export type IndiceMarcadores = ReturnType<typeof indexarMarcadores>;

export function camposOficiais(ponto: ObjetoJson) {
  const dados = Object.fromEntries(camposPonto.filter(c => ponto[c] !== undefined).map(c => [c, ponto[c]]));
  if (dados.spoiler) {
    const spoiler = objetoOuVazio(dados.spoiler);
    dados.spoiler = { revelar_na_etapa: spoiler.revelar_na_etapa, texto: spoiler.texto };
  }
  if (dados.passosRelacionados) {
    dados.passosRelacionados = itens(dados.passosRelacionados).map(v => ({ capitulo: v.capitulo, passo: v.passo }));
  }
  return dados;
}

function mesclar(anterior: ObjetoJson | undefined, ponto: ObjetoJson) {
  if (!anterior) return ponto;
  const unido = { ...anterior, ...ponto };
  delete unido.x;
  delete unido.y;
  for (const campo of ['conquistas', 'itens', 'destinosNoMapa']) {
    if (ponto[campo] !== undefined) unido[campo] = [...new Set([...ids(anterior[campo]), ...ids(ponto[campo])])];
  }
  if (anterior.capitulo && (anterior.capitulo !== unido.capitulo || anterior.passo !== unido.passo)) {
    throw new Error('Conflito no capítulo ou na etapa principal. Revise o vínculo no editor.');
  }
  if (anterior.spoiler) unido.spoiler = { ...objetoOuVazio(anterior.spoiler), ...objetoOuVazio(ponto.spoiler) };
  if (anterior.passosRelacionados || ponto.passosRelacionados) {
    const etapas = new Map<string, ObjetoJson>();
    for (const etapa of [...itens(anterior.passosRelacionados), ...itens(ponto.passosRelacionados)]) {
      const chave = etapa.capitulo + '/' + etapa.passo;
      etapas.set(chave, { ...etapa, ...etapas.get(chave) });
    }
    unido.passosRelacionados = [...etapas.values()];
  }
  return unido;
}

export function avaliarMarcador(ctx: IndiceMarcadores, r: RegistroMarcador, bases?: Map<string, BaseRaster>) {
  const { indice, regioes, anteriores, reservados, midia } = ctx;
  const id = idMapa(r.ponto);
  const anterior = indice.porPonto.get(id);
  const regiao = regioes.get(r.regiao);
  const base = bases?.get(r.regiao) ?? (regiao && baseRaster(regiao));
  const local = base && ctx.locais.get(base.imagem);
  if (base && local && !bases) base.sha256 = calculados.get(local);
  const problemas: string[] = [];
  const conflitos: string[] = [];
  if (anteriores.has(id) && !anterior || !anterior && reservados.has(id)) conflitos.push('ID reservado ou ambíguo.');
  if (anterior && anteriores.get(id) !== regiao) conflitos.push('ID existente em outra região.');
  if (regiao && avancada(regiao) || r.estado === 'blocos') conflitos.push('Terreno em blocos · somente leitura.');
  if (!regiao) problemas.push('Associe uma região raster.');
  else if (!base || !midia(base.imagem)) problemas.push('Imagem ou dimensões indisponíveis.');
  if (r.ponto.icone && !midia(r.ponto.icone)) problemas.push('Ícone indisponível na biblioteca.');
  const invalida = !!r.posicao && (!!r.base && !dentro(r.base, r.posicao.x, r.posicao.y)
    || !!base && !dentro(base, r.posicao.x, r.posicao.y) || r.posicao.x < 0 || r.posicao.y < 0);
  const corresponde = correspondeBase(r.base, base);
  if (invalida) problemas.push('Coordenadas fora dos limites.');
  else if (!r.posicao) problemas.push('Sem posição.');
  else if (!corresponde) problemas.push('Correspondência da imagem base pendente.');
  const analise = indice.analisar(regiao ?? {}, { ...r.ponto, ...r.posicao }, anterior ?? null);
  const referencias = analise.problemas.filter(m => m !== 'Coordenadas inválidas' && m !== 'ID inválido ou repetido');
  const vinculados = [
    ...ids(r.ponto.conquistas).map(id => indice.porMeta.get(id)),
    ...ids(r.ponto.itens).map(id => ctx.listaDoItem.get(indice.porItem.get(id)!)),
  ].filter((v): v is ObjetoJson => !!v && v.edicoes !== undefined);
  if (ctx.edicoes.length && vinculados.length && !ctx.edicoes.some(e => vinculados.every(v => aplica(v, e)))) {
    referencias.push('Conquistas e itens sem edição comum.');
  }
  problemas.push(...referencias);
  if (r.estado === 'proposta') problemas.push('Aguardando revisão visual.');
  const posicao = corresponde && !invalida && !!base && midia(base.imagem) ? r.posicao : undefined;
  return { anterior, regiao, base, corresponde, invalida, problemas, conflitos, referencias, posicao, termos: analise.termos };
}

export type AjustesMarcador = {
  ignorar?: boolean;
  regiao?: string;
  camada?: string;
  aceitar?: boolean;
};

export function revisarMarcadores(ctx: IndiceMarcadores, lote: LoteMarcadores, bases: Map<string, BaseRaster>,
  ajustes: Map<number, AjustesMarcador>, atualizar: boolean, criar: Set<string>, conferidas: Set<string>) {
  const { p, indice, pendentes, pesquisas } = ctx;
  const erros: string[] = [];
  if (identificarGuia(p) !== lote.jogo.id || idMapa(indice.mapa) !== lote.mapa) erros.push('O jogo e o mapa devem coincidir com o projeto.');
  if (!Array.isArray(indice.mapa.camadas) || !Array.isArray(indice.mapa.regioes)
    || indice.camadas.length !== indice.mapa.camadas.length || indice.regioes.length !== indice.mapa.regioes.length
    || indice.camadas.length !== indice.porCamada.size || indice.regioes.length !== ctx.regioes.size
    || indice.pontos.length !== indice.porPonto.size || indice.regioes.some(r => !Array.isArray(r.marcadores)
      || r.marcadores.length !== itens(r.marcadores).length)) erros.push('Corrija as coleções e identidades do mapa.');
  const novas = lote.camadas.filter(c => criar.has(idMapa(c)) && !indice.porCamada.has(idMapa(c)));
  const camadaNova = new Set(novas.map(idMapa));
  if (novas.some(c => ctx.camadasOriginais.has(idMapa(c)))) erros.push('A identidade da camada está reservada na fonte original.');
  if (novas.some(c => c.icone && !ctx.midia(c.icone))) erros.push('Confira os ícones das novas camadas.');
  const contagem = new Map<string, number>();
  const linhas = lote.marcadores.map((entrada, i) => {
    const ajuste = ajustes.get(i);
    const id = idMapa(entrada.ponto);
    const anterior = indice.porPonto.get(id);
    const pendente = pendentes.get(id);
    const atualizacao = !!anterior || !!pendente;
    const selecionada = (!atualizacao || atualizar) && !ajuste?.ignorar;
    const regiao = ajuste?.regiao ?? entrada.regiao;
    const camada = ajuste?.camada ?? texto(entrada.ponto.camada);
    let ponto: ObjetoJson = { ...entrada.ponto, camada };
    const conflitos: string[] = [];
    try {
      ponto = camposOficiais(mesclar(anterior, mesclar(pendente?.ponto, ponto)));
      conferirPonto(ponto, id);
    } catch (erro) { conflitos.push((erro as Error).message); }
    const pesquisa = { ...pesquisas.get(id), ...pendente?.pesquisa, ...entrada.pesquisa };
    const registro = { ...entrada, regiao, ponto, ...(Object.keys(pesquisa).length && { pesquisa }) };
    const analise = avaliarMarcador(ctx, registro, bases);
    if (registro.posicao && !analise.posicao && registro.estado !== 'proposta') {
      registro.estado = 'proposta';
      analise.problemas.push('Aguardando revisão visual.');
    }
    conflitos.push(...analise.conflitos);
    if (camadaNova.has(camada)) {
      analise.problemas = analise.problemas.filter(m => m !== 'Camada inválida');
      analise.referencias = analise.referencias.filter(m => m !== 'Camada inválida');
    }
    if (atualizacao && !ajuste?.aceitar) conflitos.push('Confirme a identidade e os vínculos da atualização.');
    if (selecionada) contagem.set(id, (contagem.get(id) ?? 0) + 1);
    const podeConfirmar = !conflitos.length && !analise.problemas.length && !!analise.posicao;
    const confirmar = selecionada && podeConfirmar && conferidas.has(regiao);
    return { i, id, entrada, registro, analise, conflitos, atualizacao, selecionada, podeConfirmar, confirmar };
  });
  for (const linha of linhas) {
    if (linha.selecionada && (contagem.get(linha.id) ?? 0) > 1) linha.conflitos.push('ID repetido na seleção. Mantenha uma ocorrência.');
  }
  const usadas = new Set(linhas.filter(l => l.selecionada).map(l => l.registro.ponto.camada));
  return { base: p, linhas, erros, novas: novas.filter(c => usadas.has(c.identificador)) };
}

export type RevisaoMarcadores = ReturnType<typeof revisarMarcadores>;

function aplicar(p: ProjetoDeGuia, registros: RegistroMarcador[], confirmados: Set<string>, novas: ObjetoJson[]) {
  const mapa = mapaDe(p);
  const pendentes = new Map(p.cartografia?.pendentes.map(r => [idMapa(r.ponto), r]));
  const pesquisas = new Map(p.cartografia?.pesquisas.map(r => [r.identificador, r.pesquisa]));
  const porRegiao = new Map<string, Map<string, ObjetoJson>>();
  const anteriores = indexarIds(pontosDe(mapa), idMapa);
  for (const registro of registros) {
    const id = idMapa(registro.ponto);
    if (!confirmados.has(id)) {
      pendentes.set(id, { ...registro, estado: registro.estado === 'confirmado' ? 'proposta' : registro.estado });
      continue;
    }
    const pontos = porRegiao.get(registro.regiao) ?? new Map<string, ObjetoJson>();
    pontos.set(id, { ...mesclar(anteriores.get(id), registro.ponto), ...registro.posicao });
    porRegiao.set(registro.regiao, pontos);
    pendentes.delete(id);
    if (registro.pesquisa) pesquisas.set(id, registro.pesquisa);
  }
  const cartografia = { pendentes: [...pendentes.values()],
    pesquisas: [...pesquisas].map(([identificador, pesquisa]) => ({ identificador, pesquisa })) };
  const novo = { ...p, cartografia };
  if (!porRegiao.size && !novas.length) return novo;
  const regioes = itens(mapa.regioes).map(r => {
    const pontos = porRegiao.get(idMapa(r));
    if (!pontos) return r;
    if (!Array.isArray(r.marcadores) || itens(r.marcadores).length !== r.marcadores.length) {
      throw new Error('Corrija a coleção de marcadores da região.');
    }
    const marcadores = itens(r.marcadores).map(pt => {
      const atualizado = pontos.get(idMapa(pt));
      pontos.delete(idMapa(pt));
      return atualizado ? manterChave(pt, atualizado) : pt;
    });
    return manterChave(r, { ...r, marcadores: [...marcadores, ...pontos.values()] });
  });
  return alterarMapa(novo, { regioes, camadas: [...itens(mapa.camadas), ...novas] });
}

export function importarMarcadores(p: ProjetoDeGuia, revisao: RevisaoMarcadores) {
  if (p !== revisao.base) throw new Error('O projeto mudou. Revise o arquivo novamente.');
  const linhas = revisao.linhas.filter(l => l.selecionada);
  if (!linhas.length || revisao.erros.length || linhas.some(l => l.conflitos.length)) throw new Error('Revise a seleção e os conflitos.');
  return aplicar(p, linhas.map(l => l.registro), new Set(linhas.filter(l => l.confirmar).map(l => l.id)), revisao.novas);
}

export function confirmarMarcador(ctx: IndiceMarcadores, r: RegistroMarcador, bases: Map<string, BaseRaster>) {
  const id = idMapa(r.ponto);
  const pendente = ctx.pendentes.get(id);
  if (!pendente) throw new Error('O registro saiu da fila. Revise o projeto.');
  const base = bases.get(r.regiao);
  if (!correspondeBase(r.base, base) || !r.posicao) {
    throw new Error('Posicione o marcador sobre a imagem atual.');
  }
  const ponto = camposOficiais(mesclar(ctx.indice.porPonto.get(id), r.ponto));
  conferirPonto(ponto, id);
  const registro = { ...r, ponto, base, estado: 'confirmado' as const };
  const analise = avaliarMarcador(ctx, registro, bases);
  const erros = [...analise.conflitos, ...analise.problemas];
  if (erros.length || !analise.posicao) throw new Error(erros.join(' · ') || 'Confirme uma posição.');
  return aplicar(ctx.p, [registro], new Set([id]), []);
}

export function atualizarFila(p: ProjetoDeGuia, r: RegistroMarcador, fora: boolean) {
  conferirPonto(r.ponto, idMapa(r.ponto));
  const cartografia = p.cartografia;
  if (!cartografia?.pendentes.some(v => idMapa(v.ponto) === idMapa(r.ponto))) throw new Error('O registro saiu da fila.');
  const pendentes = cartografia.pendentes.map(v => idMapa(v.ponto) === idMapa(r.ponto) ? { ...r, fora } : v);
  return { ...p, cartografia: { ...cartografia, pendentes } };
}
