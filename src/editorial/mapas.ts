import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { alterarCampos, alterarRevisaoDoMapa, fichaDe, gerarId, indexarIds, ids, itens, nome, objetoOuVazio, texto, type Campos } from './editores.ts';
import { objeto, type Json, type ObjetoJson } from './json.ts';
import { mover, substituir } from './preparacao.ts';
import type { ProjetoDeGuia } from './projeto.ts';
import { dimensoes, dentro, type Posicao, type Tamanho } from './cartografia.ts';
import { limiteDePixels } from './dimensoes-imagem.ts';

export const mapaDe = (p: ProjetoDeGuia) => objetoOuVazio(p.rascunho.mapa?.mapa);
export const idMapa = (r: ObjetoJson) => texto(r.identificador);
export const tituloMapa = (r: ObjetoJson) => nome(r) || idMapa(r) || 'Sem título';
export const avancada = (r: ObjetoJson) => r.terreno !== undefined;
export const tamanhoRegiao = (r: ObjetoJson) => dimensoes(r.largura, r.altura);
export const pontosDe = (mapa: ObjetoJson) => itens(mapa.regioes).flatMap(r => itens(r.marcadores));

export function caminhoDoPonto(p: ProjetoDeGuia, ponto: ObjetoJson) {
  const regioes = mapaDe(p).regioes;
  if (!Array.isArray(regioes)) return '/mapa';
  for (const [i, regiao] of regioes.entries()) {
    if (!objeto(regiao) || !Array.isArray(regiao.marcadores)) continue;
    const posicao = regiao.marcadores.indexOf(ponto);
    if (posicao >= 0) return '/mapa/regioes/' + i + '/marcadores/' + posicao;
  }
  return '/mapa';
}

export function criarMapa(p: ProjetoDeGuia) {
  const { catalogo, mapa } = p.rascunho;
  if (!catalogo || !ehIdentificador(catalogo.id)) throw new Error('Adicione uma entrada de catálogo com ID válido.');
  if (mapa || catalogo.mapa !== undefined || p.original?.mapa || p.original?.catalogo?.mapa !== undefined) {
    throw new Error('Preserve o mapa existente ou importe a fonte anunciada no catálogo.');
  }
  const fonte = { mapa: {
    identificador: catalogo.id, titulo: 'Mapa de ' + (texto(catalogo.titulo) || catalogo.id),
    camadas: [], regioes: [],
  } };
  return alterarRevisaoDoMapa({ ...p, rascunho: { ...p.rascunho, mapa: fonte } }, '1.0.0');
}

export function alterarMapa(p: ProjetoDeGuia, campos: Campos) {
  if (Object.hasOwn(campos, 'identificador')) throw new Error('Preserve o identificador do mapa.');
  const fonte = p.rascunho.mapa;
  if (!fonte || !objeto(fonte.mapa)) throw new Error('Confira a fonte do mapa.');
  const mapa = alterarCampos(fonte.mapa, campos);
  return { ...p, rascunho: { ...p.rascunho, mapa: { ...fonte, mapa } } };
}

type Grupo = 'camadas' | 'regioes' | 'marcadores';
function registros(mapa: ObjetoJson, grupo: Grupo) {
  return grupo === 'marcadores' ? pontosDe(mapa) : itens(mapa[grupo]);
}

function novoId(p: ProjetoDeGuia, grupo: Grupo, titulo: string) {
  const usados = new Set<Json>();
  if (grupo === 'marcadores') {
    for (const r of p.cartografia?.pendentes ?? []) usados.add(r.ponto.identificador);
  }
  for (const mapa of [mapaDe(p), objetoOuVazio(p.original?.mapa?.mapa)]) {
    for (const r of registros(mapa, grupo)) usados.add(r.identificador);
  }
  return gerarId(titulo, usados);
}

export function importado(p: ProjetoDeGuia, grupo: Grupo, r: ObjetoJson) {
  return registros(objetoOuVazio(p.original?.mapa?.mapa), grupo).some(v => v.identificador === r.identificador);
}

export function dependencias(p: ProjetoDeGuia, grupo: Grupo, r: ObjetoJson) {
  const mapa = mapaDe(p);
  const id = idMapa(r);
  const refs = grupo === 'regioes' ? itens(r.marcadores) : pontosDe(mapa).filter(pt =>
    grupo === 'camadas' ? pt.camada === id : ids(pt.destinosNoMapa).includes(id));
  const motivos = refs.map(tituloMapa);
  for (const r of p.cartografia?.pendentes ?? []) {
    if (grupo === 'regioes' ? r.regiao === id : grupo === 'camadas' ? r.ponto.camada === id :
      idMapa(r.ponto) === id || ids(r.ponto.destinosNoMapa).includes(id)) {
      motivos.push('Fila · ' + tituloMapa(r.ponto));
    }
  }
  if (importado(p, grupo, r)) motivos.unshift('Identidade importada');
  if (grupo === 'regioes' && (avancada(r) || !Array.isArray(r.marcadores) || refs.length !== r.marcadores.length)) {
    motivos.unshift('Terreno avançado ou marcadores inválidos');
  }
  if (grupo === 'marcadores' && pontosDe(mapa).some(pt => pt.destinosNoMapa !== undefined &&
    (!Array.isArray(pt.destinosNoMapa) || pt.destinosNoMapa.length !== ids(pt.destinosNoMapa).length))) {
    motivos.unshift('Destinos inválidos no mapa');
  }
  if (grupo === 'camadas' && itens(mapa.regioes).some(reg => avancada(reg) && itens(reg.marcadores).some(pt => pt.camada === id))) {
    motivos.unshift('Camada usada pelo terreno em blocos');
  }
  return motivos;
}

function lista(valor: Json) {
  if (!Array.isArray(valor)) throw new Error('Confira a estrutura da coleção no arquivo importado.');
  return valor;
}

export function editarEstrutura(p: ProjetoDeGuia, grupo: 'camadas' | 'regioes', anterior: ObjetoJson | undefined, campos?: Campos) {
  const bruto = lista(mapaDe(p)[grupo]);
  if (anterior && avancada(anterior)) throw new Error('Região em blocos disponível para leitura.');
  if (!campos) {
    if (!anterior || dependencias(p, grupo, anterior).length) throw new Error('Confira as dependências antes de remover.');
    return alterarMapa(p, { [grupo]: substituir(bruto, anterior) });
  }
  if (Object.hasOwn(campos, 'identificador')) throw new Error('Os identificadores do mapa são fixos.');
  if (anterior && grupo === 'regioes' && ['imagem', 'largura', 'altura'].some(c => Object.hasOwn(campos, c))
    && importado(p, grupo, anterior)) throw new Error('Preserve a cartografia importada.');
  const base: ObjetoJson = anterior ?? (grupo === 'regioes' ? { imagem: '', largura: 0, altura: 0, marcadores: [] } : {});
  const registro = alterarCampos(base, campos);
  registro.identificador = anterior ? anterior.identificador : novoId(p, grupo, tituloMapa(registro));
  return alterarMapa(p, { [grupo]: anterior ? substituir(bruto, anterior, registro) : [...bruto, registro] });
}

export function ordenarMapa(p: ProjetoDeGuia, grupo: 'camadas' | 'regioes', registro: ObjetoJson, delta: number) {
  const bruto = lista(mapaDe(p)[grupo]);
  const posicao = bruto.indexOf(registro);
  return alterarMapa(p, { [grupo]: mover(bruto, posicao, posicao + delta) });
}

export function definirImagem(p: ProjetoDeGuia, regiao: ObjetoJson, imagem: string, tamanho?: Tamanho, confirmar = false) {
  const mudou = imagem !== regiao.imagem || !!tamanho && (tamanho.largura !== regiao.largura || tamanho.altura !== regiao.altura);
  if (!mudou) return p;
  if (tamanho && (!dimensoes(tamanho.largura, tamanho.altura) || tamanho.largura * tamanho.altura > limiteDePixels)) {
    throw new Error('Use dimensões válidas de até 40 megapixels.');
  }
  if (importado(p, 'regioes', regiao)) throw new Error('A imagem e as dimensões da região importada estão protegidas.');
  if (lista(regiao.marcadores).length && !confirmar) throw new Error('Confirme a preservação das coordenadas antes de trocar a imagem.');
  return editarEstrutura(p, 'regioes', regiao, { imagem, largura: tamanho?.largura ?? 0, altura: tamanho?.altura ?? 0 });
}

export function novoPonto(camada: string, posicao: Posicao, copia?: ObjetoJson): ObjetoJson {
  return {
    titulo: copia ? tituloMapa(copia) + ' (cópia)' : '', texto: texto(copia?.texto), camada,
    ...posicao, conquistas: [], itens: [], spoiler: null,
  };
}

export function guardarPonto(p: ProjetoDeGuia, regiao: ObjetoJson, anterior: ObjetoJson | undefined, ponto?: ObjetoJson) {
  if (avancada(regiao)) throw new Error('Região em blocos disponível para leitura.');
  const bruto = lista(regiao.marcadores);
  if (!ponto && (!anterior || dependencias(p, 'marcadores', anterior).length)) throw new Error('Confira as dependências antes de remover.');
  if (ponto) {
    const tamanho = tamanhoRegiao(regiao);
    if (!tamanho || !dentro(tamanho, ponto.x, ponto.y)) throw new Error('Informe coordenadas dentro da imagem.');
    if (!indexarIds(itens(mapaDe(p).camadas), idMapa).has(texto(ponto.camada))) {
      throw new Error('Selecione uma camada válida.');
    }
    if (anterior && anterior.identificador !== ponto.identificador) throw new Error('Preserve a identidade do marcador.');
    if (ids(ponto.destinosNoMapa).some(id => id === anterior?.identificador)) throw new Error('Escolha outro marcador como destino.');
    if (!anterior && !ehTexto(regiao.imagem)) throw new Error('Selecione a imagem da região.');
    if (ponto.zoomDeAparicao !== undefined && (typeof ponto.zoomDeAparicao !== 'number' ||
      !(ponto.zoomDeAparicao >= 0 && ponto.zoomDeAparicao <= 7))) throw new Error('Use um zoom de 0 a 7.');
    if (!ehTexto(ponto.titulo) || !ehTexto(ponto.texto)) throw new Error('Informe o título e a descrição.');
    ponto = { ...ponto, identificador: anterior ? anterior.identificador : novoId(p, 'marcadores', tituloMapa(ponto)) };
  }
  const marcadores = anterior ? substituir(bruto, anterior, ponto) : ponto ? [...bruto, ponto] : bruto;
  const novo = editarEstrutura(p, 'regioes', regiao, { marcadores });
  if (!ponto && anterior && p.cartografia) {
    const pesquisas = p.cartografia.pesquisas.filter(r => r.identificador !== idMapa(anterior));
    return { ...novo, cartografia: { ...p.cartografia, pesquisas } };
  }
  return novo;
}

export function indexarMapa(p: ProjetoDeGuia) {
  const mapa = mapaDe(p);
  const ficha = fichaDe(p.rascunho);
  const regioes = itens(mapa.regioes);
  const camadas = itens(mapa.camadas);
  const pontos = regioes.flatMap(regiao => itens(regiao.marcadores).map(ponto => ({ regiao, ponto })));
  const conquistas = itens(ficha.conquistas);
  const capitulos = itens(ficha.capitulos);
  const listas = itens(ficha.listas);
  const objetivos = listas.flatMap(lista => itens(lista.itens).map(item => ({ lista, item })));
  const porPonto = indexarIds(pontos.map(v => v.ponto), idMapa);
  const porCamada = indexarIds(camadas, idMapa);
  const porMeta = indexarIds(conquistas);
  const porItem = indexarIds(objetivos.map(v => v.item));
  const listaDoItem = new Map(objetivos.map(v => [v.item, v.lista]));
  const porCapitulo = indexarIds(capitulos);
  const passos = new Map(capitulos.map(c => [c, indexarIds(itens(c.passos))]));
  const entradas = new Map<string, ObjetoJson[]>();
  const contagem = new Map<string, number>();
  for (const { ponto } of pontos) {
    const camada = texto(ponto.camada);
    contagem.set(camada, (contagem.get(camada) ?? 0) + 1);
    for (const destino of ids(ponto.destinosNoMapa)) {
      const refs = entradas.get(destino) ?? [];
      refs.push(ponto);
      entradas.set(destino, refs);
    }
  }
  function analisar(regiao: ObjetoJson, ponto: ObjetoJson, anterior: ObjetoJson | null = ponto) {
    const tamanho = tamanhoRegiao(regiao);
    const problemas: string[] = [];
    const termos = [tituloMapa(regiao), idMapa(regiao), idMapa(ponto), texto(ponto.titulo), texto(ponto.texto), texto(ponto.termos_busca)];
    const camada = porCamada.get(texto(ponto.camada));
    if (camada) termos.push(tituloMapa(camada), idMapa(camada));
    else problemas.push('Camada inválida');
    if (porPonto.get(idMapa(ponto)) !== (anterior ?? undefined)) problemas.push('ID inválido ou repetido');
    if (!ehTexto(ponto.titulo) || !ehTexto(ponto.texto)) problemas.push('Título ou descrição pendente');
    if (!avancada(regiao) && (!tamanho || !dentro(tamanho, ponto.x, ponto.y))) problemas.push('Coordenadas inválidas');
    let vinculado = !!ponto.capitulo || !!entradas.get(idMapa(ponto))?.length;
    if (ponto.zoomDeAparicao !== undefined && (typeof ponto.zoomDeAparicao !== 'number' ||
      !(ponto.zoomDeAparicao >= 0 && ponto.zoomDeAparicao <= 7))) problemas.push('Zoom inválido');
    if (ponto.passosRelacionados !== undefined && (!ponto.capitulo || !Array.isArray(ponto.passosRelacionados) ||
      itens(ponto.passosRelacionados).length !== ponto.passosRelacionados.length)) problemas.push('Etapas relacionadas inválidas');
    for (const campo of ['conquistas', 'itens', 'destinosNoMapa']) {
      const indice = campo === 'conquistas' ? porMeta : campo === 'itens' ? porItem : porPonto;
      const valores = ponto[campo];
      if (campo === 'destinosNoMapa' && valores === undefined) continue;
      if (!Array.isArray(valores) || valores.length !== ids(valores).length) problemas.push('Formato inválido · ' + campo);
      for (const id of ids(valores)) {
        vinculado = true;
        const alvo = indice.get(id);
        if (!alvo || alvo === anterior || campo === 'destinosNoMapa' && id === idMapa(ponto)) problemas.push('Referência inválida · ' + id);
        else {
          termos.push(id, tituloMapa(alvo), texto(alvo.texto));
          const lista = listaDoItem.get(alvo);
          if (lista) termos.push(nome(lista), texto(lista.id));
        }
      }
    }
    for (const ref of [ponto, ...itens(ponto.passosRelacionados)]) {
      if (ref === ponto && ref.capitulo === undefined && ref.passo === undefined) continue;
      const c = porCapitulo.get(texto(ref.capitulo));
      const passo = c && passos.get(c)?.get(texto(ref.passo));
      if (c) termos.push(nome(c), texto(c.id));
      if (passo) termos.push(nome(passo), texto(passo.id));
      if (!c || !passo && (ref !== ponto || ref.passo !== undefined)) problemas.push('Vínculo de roteiro inválido');
    }
    const spoiler = objetoOuVazio(ponto.spoiler);
    if (ponto.spoiler !== null && (!porCapitulo.has(texto(spoiler.revelar_na_etapa)) || !ehTexto(spoiler.texto))) {
      problemas.push('Spoiler incompleto');
    }
    return { problemas, termos: termos.join(' '), vinculado };
  }
  return { mapa, regioes, camadas, pontos, capitulos, objetivos, porPonto, porCamada, porMeta, porItem,
    porCapitulo, passos, entradas, contagem, analisar };
}

export type IndiceMapa = ReturnType<typeof indexarMapa>;
