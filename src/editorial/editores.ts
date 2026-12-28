import { ehChaveDaConquistaSteam, ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { jsonEquivalente, objeto, type Json, type ObjetoJson } from './json.ts';
import type { DadosDoGuia, ProjetoDeGuia } from './projeto.ts';

export const plataformas = { steam: 'Steam', xbox: 'Xbox', playstation: 'PlayStation' };
export const graus = ['Bronze', 'Prata', 'Ouro', 'Platina'];
export type Colecao = 'edicoes' | 'expansoes' | 'conquistas';
export type Secao = Colecao | 'geral' | 'preparacao' | 'roteiro' | 'checklist' | 'mapas' | 'midias' | 'fontes' | 'validacao' | 'publicacao';
export type Campos = Record<string, Json | undefined>;
export const texto = (valor: unknown) => typeof valor === 'string' ? valor : '';
export const objetoOuVazio = (valor: unknown) => objeto(valor) ? valor : {};
export const itens = (valor: Json | undefined) => Array.isArray(valor) ? valor.filter(objeto) : [];
export const ids = (valor: Json | undefined) => Array.isArray(valor) ? valor.filter(ehTexto) : [];
export const nome = (item: ObjetoJson) => texto(item.titulo ?? item.rotulo) || texto(item.id);
export const fichaDe = (dados: DadosDoGuia) => objetoOuVazio(dados.guia.ficha);
export const registros = (dados: DadosDoGuia, tipo: Colecao) => itens(fichaDe(dados)[tipo]);

export function alterarCampos(item: ObjetoJson, campos: Campos) {
  const novo = { ...item };
  for (const [campo, valor] of Object.entries(campos)) {
    if (valor === undefined) delete novo[campo];
    else novo[campo] = valor;
  }
  return novo;
}

export function gerarId(titulo: string, usados: ReadonlySet<Json>) {
  const base = titulo.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '') || 'registro';
  let id = base;
  for (let n = 2; usados.has(id); n++) {
    const sufixo = '-' + n;
    id = base.slice(0, 100 - sufixo.length).replace(/-$/, '') + sufixo;
  }
  return id;
}

export function sugerirId(titulo: string, existentes: ObjetoJson[] = []) {
  return gerarId(titulo, new Set(existentes.map(item => item.id)));
}

export function alterarGeral(projeto: ProjetoDeGuia, alvo: 'catalogo' | 'resumo' | 'ficha', campos: Campos) {
  const { guia, catalogo } = projeto.rascunho;
  const rascunho = { ...projeto.rascunho };
  if (alvo === 'ficha') {
    rascunho.guia = { ...guia, ficha: alterarCampos(fichaDe(rascunho), campos) };
  } else if (catalogo) {
    if (alvo === 'catalogo' && Object.hasOwn(campos, 'id') && (projeto.original || rascunho.mapa || !ehIdentificador(campos.id))) {
      throw new Error('Preserve o identificador do guia vinculado ou use um ID válido.');
    }
    rascunho.catalogo = alvo === 'catalogo' ? alterarCampos(catalogo, campos)
      : { ...catalogo, ficha: alterarCampos(objetoOuVazio(catalogo.ficha), campos) };
    if (alvo === 'catalogo' && campos.versao !== undefined && Object.hasOwn(guia, 'versao')) {
      rascunho.guia = { ...guia, versao: campos.versao };
    }
  }
  return { ...projeto, rascunho };
}

export function alterarRevisaoDoMapa(projeto: ProjetoDeGuia, versao: string): ProjetoDeGuia {
  const { catalogo, mapa } = projeto.rascunho;
  if (!catalogo || !mapa) throw new Error('Adicione o catálogo e o mapa antes de definir a revisão.');
  return {
    ...projeto,
    rascunho: {
      ...projeto.rascunho,
      catalogo: { ...catalogo, mapa: { ...objetoOuVazio(catalogo.mapa), formato: 2, versao } },
      mapa: Object.hasOwn(mapa, 'versao') ? { ...mapa, versao } : mapa,
    },
  };
}

export function erroEstimativa(valor: Json | undefined, limite: number) {
  const { minimo, maximo } = objetoOuVazio(valor);
  if (minimo === undefined) return 'Informe o mínimo.';
  if (typeof minimo !== 'number' || minimo <= 0 || minimo > limite ||
    maximo !== undefined && (typeof maximo !== 'number' || maximo <= 0 || maximo > limite)) {
    return 'Use valores maiores que zero e de até ' + limite + '.';
  }
  if (typeof maximo === 'number' && maximo < minimo) return 'O máximo precisa ser igual ou superior ao mínimo.';
}

export function origem(projeto: ProjetoDeGuia, tipo: Colecao, item: ObjetoJson) {
  const original = projeto.original && registros(projeto.original, tipo).find(r => r.id === item.id);
  if (!original) return 'Novo';
  return jsonEquivalente(item, original) ? 'Importado' : 'Modificado';
}

export function aplica(item: ObjetoJson, edicao: ObjetoJson) {
  return item.edicoes === undefined || ids(item.edicoes).includes(texto(edicao.id));
}

export function dependencias(dados: DadosDoGuia, tipo: Colecao, id: string) {
  const ficha = fichaDe(dados);
  const refs: string[] = [];
  if (tipo === 'edicoes') {
    for (const campo of ['conquistas', 'listas']) {
      for (const item of itens(ficha[campo])) {
        if (ids(item.edicoes).includes(id)) refs.push((campo === 'listas' ? 'Checklist' : 'Conquista') + ' · ' + nome(item));
      }
    }
  }
  if (tipo === 'expansoes') {
    for (const campo of ['capitulos', 'conquistas']) {
      for (const item of itens(ficha[campo])) {
        if (item.expansao === id) refs.push((campo === 'capitulos' ? 'Capítulo' : 'Conquista') + ' · ' + nome(item));
      }
    }
  }
  if (tipo === 'conquistas') {
    for (const edicao of itens(ficha.edicoes)) {
      if (edicao.platina === id) refs.push('Platina · ' + nome(edicao));
      if (Object.hasOwn(chaves(edicao), id)) refs.push('Steam · ' + nome(edicao));
    }
    const mapa = objetoOuVazio(dados.mapa?.mapa);
    for (const regiao of itens(mapa.regioes)) {
      for (const ponto of itens(regiao.marcadores)) {
        if (ids(ponto.conquistas).includes(id)) refs.push('Mapa · ' + texto(ponto.titulo ?? ponto.identificador));
      }
    }
  }
  return refs;
}

export function chaves(edicao: ObjetoJson) {
  return objetoOuVazio(objetoOuVazio(edicao.steam).conquistas);
}

export function verificarChaves(edicao: ObjetoJson) {
  const mapa = chaves(edicao);
  const vistas = new Set<Json>();
  const repetidas = new Set<Json>();
  for (const chave of Object.values(mapa)) {
    if (vistas.has(chave)) repetidas.add(chave);
    vistas.add(chave);
  }
  return (id: string) => {
    const chave = mapa[id];
    if (!chave) return 'Sem correspondência';
    if (!ehChaveDaConquistaSteam(chave)) return 'Use até 128 letras, números, hífens ou sublinhados.';
    if (repetidas.has(chave)) return 'Chave repetida nesta edição.';
  };
}

export function sincronizarPlataformas(projeto: ProjetoDeGuia) {
  const { catalogo } = projeto.rascunho;
  if (!catalogo) return projeto;
  const familias = new Set(registros(projeto.rascunho, 'edicoes').map(e => texto(e.plataforma)));
  const anunciadas = ids(catalogo.plataformas).filter(p => familias.delete(p.trim().toLowerCase()));
  for (const familia of familias) {
    if (Object.hasOwn(plataformas, familia)) anunciadas.push(plataformas[familia as keyof typeof plataformas]);
  }
  if (catalogo.plataformas !== undefined && jsonEquivalente(catalogo.plataformas, anunciadas)) return projeto;
  return alterarGeral(projeto, 'catalogo', { plataformas: anunciadas });
}

function atualizarLista(projeto: ProjetoDeGuia, tipo: Colecao, lista: Json[], sincronizar = false) {
  const alterado = alterarGeral(projeto, 'ficha', { [tipo]: lista });
  return sincronizar ? sincronizarPlataformas(alterado) : alterado;
}

function conferirEdicao(novo: ObjetoJson, original?: ObjetoJson) {
  if (!Object.hasOwn(plataformas, texto(novo.plataforma))) throw new Error('Escolha uma plataforma oficial.');
  if (novo.steam !== undefined && novo.plataforma !== 'steam') throw new Error('Resolva a integração Steam antes de trocar a plataforma.');
  if (original?.platina && novo.platina !== original.platina) throw new Error('Preserve a platina publicada.');
  if (objeto(original?.steam)) {
    const atual = objetoOuVazio(novo.steam);
    if (original.steam.appId !== atual.appId || Object.entries(chaves(original)).some(([id, chave]) => chaves(novo)[id] !== chave)) {
      throw new Error('Preserve o AppID e as correspondências publicadas.');
    }
  }
}

function conferirVinculos(ficha: ObjetoJson, meta: ObjetoJson, campos: Campos) {
  if (Object.hasOwn(campos, 'capitulo') && meta.capitulo !== undefined && !itens(ficha.capitulos).some(c => c.id === meta.capitulo)) {
    throw new Error('Selecione um capítulo existente.');
  }
  if (Object.hasOwn(campos, 'expansao') && meta.expansao !== undefined && !itens(ficha.expansoes).some(e => e.id === meta.expansao)) {
    throw new Error('Selecione uma expansão existente.');
  }
  if (Object.hasOwn(campos, 'passos') && ids(meta.passos).some(id => !passosDoCapitulo(ficha, meta).some(p => p.id === id))) {
    throw new Error('Selecione passos do capítulo escolhido.');
  }
  if (Object.hasOwn(campos, 'edicoes') || Object.hasOwn(campos, 'listas')) {
    const compativeis = listasCompativeis(ficha, meta);
    if (ids(meta.listas).some(id => !compativeis.some(l => l.id === id))) {
      throw new Error('Desvincule as listas que não cobrem todas as edições selecionadas.');
    }
  }
}

export function guardarRegistro(projeto: ProjetoDeGuia, tipo: Colecao, anterior: ObjetoJson | undefined, campos: Campos) {
  const dados = projeto.rascunho;
  const lista = fichaDe(dados)[tipo];
  const brutos = Array.isArray(lista) ? lista : [];
  const indice = anterior ? brutos.indexOf(anterior) : -1;
  if (anterior && indice < 0) throw new Error('Selecione o registro atual.');
  const novo = alterarCampos(anterior ?? {}, campos);
  const id = texto(novo.id);
  const outros = brutos.filter(item => item !== anterior).filter(objeto);
  if (!ehIdentificador(id)) throw new Error('Use até 100 letras minúsculas, números e hífens entre segmentos.');
  if (outros.some(item => item.id === id)) throw new Error('Identificador já usado nesta seção.');
  if (tipo === 'expansoes' && outros.some(item => item.titulo === novo.titulo)) throw new Error('Use títulos distintos para as expansões.');
  if (anterior && anterior.id !== id && dependencias(dados, tipo, texto(anterior.id)).length) {
    throw new Error('Resolva os vínculos antes de mudar o identificador.');
  }
  const original = projeto.original && registros(projeto.original, tipo).find(item => item.id === anterior?.id);
  if (original && (id !== original.id || tipo === 'edicoes' && novo.plataforma !== original.plataforma)) {
    throw new Error('Preserve a identidade importada e a plataforma da edição.');
  }
  if (tipo === 'edicoes') {
    conferirEdicao(novo, original);
    if (id !== anterior?.id) {
      const ficha = fichaDe(dados);
      const conflito = itens(ficha.conquistas).find(meta => aplica(meta, novo) &&
        itens(ficha.listas).some(l => ids(meta.listas).includes(texto(l.id)) && !aplica(l, novo)));
      if (conflito) throw new Error('Inclua a nova edição nas listas da conquista ' + nome(conflito) + ' antes de ampliar sua cobertura.');
    }
    if (anterior && anterior.plataforma !== novo.plataforma && anterior.platina) {
      throw new Error('Desvincule a meta de platina antes de trocar a plataforma.');
    }
    if (campos.platina && !registros(dados, 'conquistas').some(m => m.id === campos.platina && !m.expansao && aplica(m, novo))) {
      throw new Error('Escolha uma conquista do jogo base aplicável à edição.');
    }
  }
  if (tipo === 'conquistas' && anterior) {
    const edicoes = registros(dados, 'edicoes');
    const publicadas = projeto.original ? registros(projeto.original, 'edicoes') : [];
    if (original && publicadas.some(e => aplica(original, e) && !aplica(novo, e))) {
      throw new Error('Preserve a cobertura das edições publicadas.');
    }
    if (edicoes.some(e => (!aplica(novo, e) && (e.platina === id || Object.hasOwn(chaves(e), id))) ||
      e.platina === id && novo.expansao)) {
      throw new Error('Resolva a platina ou a chave Steam vinculada antes de mudar a aplicabilidade.');
    }
    if (novo.capitulo !== anterior.capitulo && (ids(anterior.passos).length || ids(novo.passos).length)) {
      throw new Error('Desvincule os passos antes de mudar o capítulo.');
    }
    conferirVinculos(fichaDe(dados), novo, campos);
  }
  const resultado = brutos.slice();
  resultado[indice < 0 ? brutos.length : indice] = novo;
  return atualizarLista(projeto, tipo, resultado, tipo === 'edicoes' && novo.plataforma !== anterior?.plataforma);
}

export function removerRegistro(projeto: ProjetoDeGuia, tipo: Colecao, item: ObjetoJson) {
  if (origem(projeto, tipo, item) !== 'Novo') throw new Error('Preserve o registro importado.');
  const refs = dependencias(projeto.rascunho, tipo, texto(item.id));
  if (refs.length) throw new Error('Resolva os vínculos antes de remover. ' + refs.join(', '));
  const lista = fichaDe(projeto.rascunho)[tipo];
  if (!Array.isArray(lista) || !lista.includes(item)) throw new Error('Selecione o registro atual.');
  return atualizarLista(projeto, tipo, lista.filter(r => r !== item), tipo === 'edicoes');
}

export function moverConquista(projeto: ProjetoDeGuia, item: ObjetoJson, direcao: -1 | 1) {
  const lista = fichaDe(projeto.rascunho).conquistas;
  if (!Array.isArray(lista)) return projeto;
  const i = lista.indexOf(item);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= lista.length) return projeto;
  const nova = lista.slice();
  nova[i] = lista[j];
  nova[j] = item;
  return atualizarLista(projeto, 'conquistas', nova);
}

export function duplicarConquista(projeto: ProjetoDeGuia, item: ObjetoJson) {
  const titulo = nome(item) + ' (cópia)';
  const id = sugerirId(titulo, registros(projeto.rascunho, 'conquistas'));
  return guardarRegistro(projeto, 'conquistas', undefined, { ...item, titulo, id });
}


export function edicoesAusentes(edicoes: ObjetoJson[], lista: ObjetoJson, meta: ObjetoJson) {
  return edicoes.filter(e => aplica(meta, e) && !aplica(lista, e));
}

export function listasCompativeis(ficha: ObjetoJson, meta: ObjetoJson) {
  const edicoes = itens(ficha.edicoes);
  return itens(ficha.listas).filter(lista => !edicoesAusentes(edicoes, lista, meta).length);
}

export function passosDoCapitulo(ficha: ObjetoJson, meta: ObjetoJson) {
  const capitulo = itens(ficha.capitulos).find(c => c.id === meta.capitulo);
  return itens(capitulo?.passos).filter(p => ehIdentificador(p.id));
}

export function problemaDaConquista(
  ficha: ObjetoJson, meta: ObjetoJson, duplicado?: boolean, locais?: ReadonlySet<string>,
  passosPorCapitulo = new Map<Json, Set<Json>>(),
) {
  if (!ehIdentificador(meta.id)) return 'Identificador inválido';
  if (duplicado ?? itens(ficha.conquistas).some(m => m !== meta && m.id === meta.id)) return 'ID duplicado';
  if (!ehTexto(meta.titulo)) return 'Título pendente';
  if (!ehTexto(meta.descricao)) return 'Descrição pendente';
  if (!meta.capitulo) return 'Capítulo pendente';
  if (!itens(ficha.capitulos).some(c => c.id === meta.capitulo)) return 'Capítulo inexistente';
  if (meta.expansao && !itens(ficha.expansoes).some(e => e.id === meta.expansao)) return 'Expansão inexistente';
  if (meta.edicoes !== undefined && !ids(meta.edicoes).length) return 'Selecione uma edição';
  for (const campo of ['edicoes', 'passos', 'listas']) {
    if (meta[campo] === undefined) continue;
    const valores = ids(meta[campo]);
    if (campo === 'passos' && !passosPorCapitulo.has(meta.capitulo)) {
      passosPorCapitulo.set(meta.capitulo, new Set(passosDoCapitulo(ficha, meta).map(p => p.id)));
    }
    const opcoes = campo === 'passos' ? passosPorCapitulo.get(meta.capitulo)!
      : new Set((campo === 'listas' ? listasCompativeis(ficha, meta) : itens(ficha.edicoes)).map(r => r.id));
    if (new Set(valores).size !== valores.length || valores.some(id => !opcoes.has(id))) {
      return 'Confira os vínculos de ' + campo;
    }
  }
  if (meta.icone !== undefined && !ehMidiaDeGuiaOficial(meta.icone) && !locais?.has(texto(meta.icone))) return 'Ícone inválido';
  if (meta.gamerscore !== undefined && (!Number.isSafeInteger(meta.gamerscore) || Number(meta.gamerscore) <= 0)) return 'Gamerscore inválido';
  if (meta.grau !== undefined && !graus.includes(texto(meta.grau))) return 'Grau inválido';
}

export type Filtros = {
  busca?: string;
  plataforma?: string;
  edicao?: string;
  expansao?: string;
  grau?: string;
  estado?: string;
  ordem?: string;
};

export function listarConquistas(ficha: ObjetoJson, filtros: Filtros, locais?: ReadonlySet<string>) {
  const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const busca = normalizar(filtros.busca?.trim() ?? '');
  const edicoes = itens(ficha.edicoes);
  const metas = itens(ficha.conquistas);
  const vistos = new Set<Json>();
  const repetidos = new Set<Json>();
  for (const meta of metas) {
    if (vistos.has(meta.id)) repetidos.add(meta.id);
    vistos.add(meta.id);
  }
  const steamPorEdicao = new Map(edicoes.filter(e => e.plataforma === 'steam').map(e => [e, verificarChaves(e)]));
  const passosPorCapitulo = new Map<Json, Set<Json>>();
  const linhas = metas.map(meta => {
    const aplicaveis = edicoes.filter(e => aplica(meta, e));
    const steam = aplicaveis.some(e => steamPorEdicao.get(e)?.(texto(meta.id)));
    return { meta, aplicaveis, steam, problema: problemaDaConquista(ficha, meta, repetidos.has(meta.id), locais, passosPorCapitulo) };
  }).filter(({ meta, aplicaveis, steam, problema }) =>
    (!busca || normalizar(nome(meta) + ' ' + texto(meta.id)).includes(busca))
    && (!filtros.plataforma || aplicaveis.some(e => e.plataforma === filtros.plataforma))
    && (!filtros.edicao || aplicaveis.some(e => e.id === filtros.edicao))
    && (!filtros.expansao || (filtros.expansao === '*' ? !meta.expansao : meta.expansao === filtros.expansao))
    && (!filtros.grau || meta.grau === filtros.grau)
    && (!filtros.estado || (filtros.estado === 'ocultas' ? meta.oculta : filtros.estado === 'steam' ? steam :
      filtros.estado === 'sem-icone' ? !meta.icone : problema)));
  if (filtros.ordem) {
    const campo = filtros.ordem;
    linhas.sort((a, b) => texto(a.meta[campo]).localeCompare(texto(b.meta[campo]), 'pt-BR', { numeric: true }));
  }
  return linhas;
}
// Um identificador ambíguo continua visível, mas não é um destino de navegação.
export function indexarIds(registros: ObjetoJson[], chaveDoRegistro = (r: ObjetoJson) => texto(r.id)) {
  const indice = new Map<string, ObjetoJson>();
  const repetidos = new Set<string>();
  for (const registro of registros) {
    const valor = chaveDoRegistro(registro);
    if (!ehIdentificador(valor) || repetidos.has(valor)) continue;
    if (indice.has(valor)) {
      repetidos.add(valor);
      indice.delete(valor);
    } else indice.set(valor, registro);
  }
  return indice;
}
