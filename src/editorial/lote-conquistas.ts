import { ehChaveDaConquistaSteam, ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { incluirUrl, indexarMidias } from './biblioteca.ts';
import {
  alterarCampos, alterarGeral, aplica, chaves, fichaDe, gerarId, graus, guardarRegistro, ids,
  itens, objetoOuVazio, registros, texto, type Campos,
} from './editores.ts';
import type { Lote } from './intercambio-conquistas.ts';
import { jsonEquivalente, type Json, type ObjetoJson } from './json.ts';
import { identificarGuia, serializarProjeto, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';
import { mensagemDeErro } from './sessao.ts';

export type Proposta = {
  indice: number;
  anterior?: ObjetoJson;
  meta: ObjetoJson;
  campos: Campos;
  steam: ObjetoJson;
  appIds: ObjetoJson;
  erros: string[];
  avisos: string[];
  alterada: boolean;
};

export type Ajustes = {
  mapa: Map<string, string>;
  campos: Map<number, Campos>;
  aceitarId: Set<number>;
};

function porId(lista: ObjetoJson[]) {
  return new Map(lista.map(r => [texto(r.id), r]));
}

function repetir(vistos: Map<string, Proposta>, chave: string, linha: Proposta, mensagem: string) {
  const primeira = vistos.get(chave);
  if (!primeira) {
    vistos.set(chave, linha);
    return;
  }
  if (!primeira.erros.includes(mensagem)) primeira.erros.push(mensagem);
  linha.erros.push(mensagem);
}

function conferirProposta(projeto: ProjetoDeGuia, linha: Proposta) {
  const { meta, anterior, campos, erros, avisos } = linha;
  const ficha = fichaDe(projeto.rascunho);
  const edicoes = itens(ficha.edicoes);
  const aplicaveis = edicoes.filter(e => aplica(meta, e));
  const plataformas = new Set(aplicaveis.map(e => e.plataforma));
  if (!aplicaveis.length || ids(meta.edicoes).some(id => !edicoes.some(e => e.id === id))) {
    erros.push('Selecione as edições cadastradas que cobrem a conquista.');
  }
  if (meta.expansao !== undefined && !itens(ficha.expansoes).some(e => e.id === meta.expansao)) {
    erros.push('Expansão inexistente · ' + texto(meta.expansao) + '. Escolha uma expansão ou o jogo base.');
  }
  if (meta.grau !== undefined && (!plataformas.has('playstation') || !graus.includes(texto(meta.grau)))) {
    erros.push('Confira o grau e a edição PlayStation.');
  }
  if (meta.gamerscore !== undefined && (!plataformas.has('xbox') || !Number.isSafeInteger(meta.gamerscore) || Number(meta.gamerscore) <= 0)) {
    erros.push('Confira o Gamerscore positivo e a edição Xbox.');
  }
  if (!ehTexto(meta.descricao)) avisos.push('Descrição pendente.');
  if (!meta.capitulo) avisos.push('Associe um capítulo antes de publicar.');
  if (meta.oculta === undefined) avisos.push('Estado oculto ausente. A conquista aparece como visível.');
  for (const e of aplicaveis) {
    if (e.plataforma !== 'steam') continue;
    const id = texto(e.id);
    const chave = linha.steam[id] ?? chaves(e)[texto(meta.id)];
    if (!ehChaveDaConquistaSteam(chave)) avisos.push('Chave Steam pendente · ' + id);
    if (!objetoOuVazio(e.steam).appId && !linha.appIds[id]) avisos.push('Cadastre o AppID em Edições · ' + id);
  }
  if (erros.length) return;
  try {
    guardarRegistro(projeto, 'conquistas', anterior, campos);
    if (campos.icone !== undefined) incluirUrl(projeto, texto(campos.icone));
  } catch (erro) { erros.push(mensagemDeErro(erro)); }
}

function proposta(indice: number, anterior: ObjetoJson | undefined, campos: Campos, steam: ObjetoJson, erros: string[]): Proposta {
  const meta = alterarCampos(anterior ?? {}, campos);
  return {
    indice, anterior, campos, meta, steam, appIds: {}, erros, avisos: [],
    alterada: !anterior || !jsonEquivalente(meta, anterior),
  };
}

export function revisarEdicao(projeto: ProjetoDeGuia, metas: ObjetoJson[], campos: Campos) {
  return metas.map((anterior, indice) => {
    const linha = proposta(indice, anterior, campos, {}, []);
    conferirProposta(projeto, linha);
    return linha;
  });
}

export function revisarLote(projeto: ProjetoDeGuia, lote: Lote, ajustes: Ajustes) {
  const ficha = fichaDe(projeto.rascunho);
  const metas = itens(ficha.conquistas);
  const existentes = porId(metas);
  const titulos = new Set(metas.map(m => texto(m.titulo).trim().toLowerCase()));
  const edicoes = porId(itens(ficha.edicoes));
  const publicadas = porId(projeto.original ? registros(projeto.original, 'edicoes') : []);
  const idsPublicados = new Set(projeto.original ? registros(projeto.original, 'conquistas').map(m => m.id) : []);
  const usadas = new Set<Json>([...existentes.keys(), ...idsPublicados, ...lote.linhas.map(l => l.dados.id)]);
  const idsVistos = new Map<string, Proposta>();
  const idsRecebidos = new Map<string, Proposta>();
  const chavesVistas = new Map<string, Proposta>();
  const erros: string[] = [];
  const avisos: string[] = [];
  const titulo = projeto.rascunho.catalogo?.titulo;
  if (identificarGuia(projeto) !== lote.jogo.id) erros.push('O ID do jogo diverge do projeto. Abra o guia correto ou corrija o arquivo.');
  if (titulo && lote.jogo.titulo && titulo !== lote.jogo.titulo) avisos.push('Título diferente no projeto · ' + texto(titulo));
  if (existentes.size !== metas.length || edicoes.size !== itens(ficha.edicoes).length) erros.push('Resolva os IDs duplicados no projeto.');
  const mapa = new Map<string, string>();
  const appIds = new Map<string, Json>();
  const destinos = new Set<string>();
  for (const origem of lote.edicoes) {
    const id = texto(origem.id);
    const destino = ajustes.mapa.get(id) ?? id;
    const e = edicoes.get(destino);
    const appId = objetoOuVazio(e?.steam).appId;
    if (!e || !ehIdentificador(e.id) || e.plataforma !== origem.plataforma && !ajustes.mapa.has(id)) {
      erros.push('Associe a edição ' + id + ' à plataforma adequada.');
    } else if (destinos.has(destino)) erros.push('Escolha destinos distintos para as edições · ' + destino);
    else if (origem.appId !== undefined && (e.plataforma !== 'steam' || appId !== undefined && appId !== origem.appId)) {
      erros.push('AppID incompatível em ' + destino + '. Confira o jogo e a edição Steam.');
    } else if (origem.appId !== undefined && appId === undefined) {
      appIds.set(destino, origem.appId);
    }
    destinos.add(destino);
    mapa.set(id, destino);
  }
  const midias = new Set(indexarMidias(projeto).map(m => m.referencia));
  const icones = new Set<Json>();
  const linhas = lote.linhas.map(({ dados, erros: invalidos }, indice) => {
    const problemas = [...invalidos];
    const { steam, id, ...campos } = dados;
    const ajustesLocais = ajustes.campos.get(indice);
    if (Array.isArray(campos.edicoes)) campos.edicoes = ids(campos.edicoes).map(id => mapa.get(id) ?? id);
    const chavesNovas: ObjetoJson = {};
    const correspondencias = new Set<string>();
    if (ehIdentificador(id) && existentes.has(id)) correspondencias.add(id);
    for (const [origem, chave] of Object.entries(objetoOuVazio(steam))) {
      const destino = mapa.get(origem) ?? origem;
      const e = edicoes.get(destino);
      if (e?.plataforma !== 'steam') {
        problemas.push('Associe a chave ' + chave + ' a uma edição Steam.');
        continue;
      }
      const donos = Object.keys(chaves(e)).filter(id => chaves(e)[id] === chave);
      for (const dono of donos) correspondencias.add(dono);
      if (donos.some(dono => !existentes.has(dono))) problemas.push('Chave Steam sem conquista no projeto · ' + destino);
      chavesNovas[destino] = chave;
    }
    if (correspondencias.size > 1) problemas.push('ID e chaves apontam para registros diferentes · ' + [...correspondencias].join(', ') + '. Corrija o arquivo.');
    const anterior = existentes.get([...correspondencias][0]);
    const alvo = texto(anterior?.id) || texto(id) || gerarId(texto(dados.titulo), usadas);
    usadas.add(alvo);
    if (!anterior && idsPublicados.has(alvo)) problemas.push('ID publicado ausente do rascunho. Recupere o registro original antes de atualizar.');
    if (anterior && id && id !== alvo && !ajustes.aceitarId.has(indice)) {
      problemas.push('A chave Steam pertence a ' + alvo + '. Confirme o ID do projeto ou corrija o arquivo.');
    }
    const alteracoes: Campos = { ...campos, id: alvo };
    if (dados.expansao === null) alteracoes.expansao = undefined;
    Object.assign(alteracoes, ajustesLocais);
    const linha = proposta(indice, anterior, alteracoes, chavesNovas, problemas);
    repetir(idsVistos, alvo, linha, 'ID repetido no lote · ' + alvo);
    if (ehIdentificador(id)) repetir(idsRecebidos, id, linha, 'ID repetido no arquivo · ' + id);
    if (!id && !anterior) linha.avisos.push('ID sugerido pelo título · ' + alvo);
    if (!anterior && titulos.has(texto(dados.titulo).trim().toLowerCase())) {
      linha.avisos.push('Título já usado no projeto. Confira a identidade pelo ID e pelas chaves Steam.');
    }
    if (!anterior && dados.edicoes === undefined && !Object.hasOwn(ajustesLocais ?? {}, 'edicoes')) {
      linha.avisos.push('Sem recorte de edições. A conquista valerá para todas, inclusive futuras.');
    }
    for (const [destino, appId] of appIds) {
      const e = edicoes.get(destino)!;
      if (aplica(linha.meta, e)) linha.appIds[destino] = appId;
    }
    if (dados.icone) {
      if (midias.has(texto(dados.icone)) || icones.has(dados.icone)) linha.avisos.push('Ícone compartilhado. A biblioteca reutiliza a referência.');
      icones.add(dados.icone);
    }
    for (const [destino, chave] of Object.entries(chavesNovas)) {
      repetir(chavesVistas, destino + ':' + chave, linha, 'Chave Steam repetida em ' + destino + ' · ' + chave);
      const e = edicoes.get(destino)!;
      if (!aplica(linha.meta, e)) problemas.push('Inclua a edição Steam ' + destino + ' na cobertura.');
      const publicada = publicadas.get(destino);
      if (publicada && Object.hasOwn(chaves(publicada), alvo) && chaves(publicada)[alvo] !== chave) {
        problemas.push('Preserve a chave Steam publicada em ' + destino + '.');
      }
      if (chaves(e)[alvo] === chave) delete chavesNovas[destino];
    }
    linha.alterada ||= Object.keys(chavesNovas).length > 0 || Object.keys(linha.appIds).length > 0;
    conferirProposta(projeto, linha);
    return linha;
  });
  const enderecos = new Set(itens(ficha.fontes).map(f => enderecoDeFonte(f.endereco)));
  const fontes = lote.fontes.filter(f => {
    const url = enderecoDeFonte(f.endereco);
    if (enderecos.has(url)) {
      avisos.push('Fonte já cadastrada ou repetida · ' + texto(f.endereco));
      return false;
    }
    enderecos.add(url);
    return true;
  });
  return { linhas, erros, avisos, fontes };
}

export function aplicarLote(projeto: ProjetoDeGuia, linhas: Proposta[], fontes: ObjetoJson[] = []) {
  let novo = projeto;
  const edicoes = new Map<string, ObjetoJson>();
  const appIds: ObjetoJson = {};
  for (const linha of linhas) {
    if (linha.erros.length || !linha.alterada) throw new Error('Selecione apenas propostas válidas com alterações.');
    novo = guardarRegistro(novo, 'conquistas', linha.anterior, linha.campos);
    if (linha.campos.icone !== undefined) novo = incluirUrl(novo, texto(linha.campos.icone));
    for (const [id, appId] of Object.entries(linha.appIds)) {
      appIds[id] = appId;
      if (!edicoes.has(id)) edicoes.set(id, {});
    }
    for (const [id, chave] of Object.entries(linha.steam)) {
      const mapa = edicoes.get(id) ?? {};
      mapa[texto(linha.meta.id)] = chave;
      edicoes.set(id, mapa);
    }
  }
  for (const [id, mapa] of edicoes) {
    const e = registros(novo.rascunho, 'edicoes').find(e => e.id === id)!;
    const steam = { ...objetoOuVazio(e.steam), ...(appIds[id] && { appId: appIds[id] }), conquistas: { ...chaves(e), ...mapa } };
    novo = guardarRegistro(novo, 'edicoes', e, { steam });
  }
  if (fontes.length) {
    const atuais = fichaDe(novo.rascunho).fontes;
    if (atuais !== undefined && !Array.isArray(atuais)) throw new Error('Corrija a lista de fontes do projeto.');
    novo = alterarGeral(novo, 'ficha', { fontes: [...(atuais ?? []), ...fontes.map(f => ({ ...f, grupo: 'conquistas' }))] });
  }
  if (new TextEncoder().encode(serializarProjeto(novo)).length > 128 * 1024 * 1024) {
    throw new Error('O lote ultrapassaria o limite de 128 MiB do projeto.');
  }
  return novo;
}
