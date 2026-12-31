import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { alterarCampos, alterarGeral, aplica, edicoesAusentes, fichaDe, gerarId, guardarRegistro, ids, itens, nome, objetoOuVazio, texto } from './editores.ts';
import type { Json, ObjetoJson } from './json.ts';
import { chave, manterChave, mover, substituir } from './preparacao.ts';
import type { ProjetoDeGuia } from './projeto.ts';
import { normalizar } from './roteiro.ts';

export type Referencia =
  | { tipo: 'Conquista'; meta: ObjetoJson }
  | { tipo: 'Roteiro'; capitulo: ObjetoJson; passo?: ObjetoJson }
  | { tipo: 'Mapa'; regiao: ObjetoJson; ponto: ObjetoJson };

const listasDe = (p: ProjetoDeGuia) => itens(fichaDe(p.rascunho).listas);

function indexar(registros: ObjetoJson[]) {
  const porId = new Map<Json, ObjetoJson>();
  const repetidos = new Set<Json>();
  for (const registro of registros) {
    if (porId.has(registro.id)) repetidos.add(registro.id);
    porId.set(registro.id, registro);
  }
  return { porId, repetidos };
}

export function indexarReferencias(conquistas: Json, capitulos: Json, mapa: Json | undefined) {
  const refsListas = new Map<Json, Referencia[]>();
  const refsItens = new Map<Json, Referencia[]>();

  function registrar(indice: Map<Json, Referencia[]>, valor: Json, ref: Referencia) {
    for (const id of new Set(ids(valor))) {
      const refs = indice.get(id) ?? [];
      refs.push(ref);
      indice.set(id, refs);
    }
  }

  for (const meta of itens(conquistas)) registrar(refsListas, meta.listas, { tipo: 'Conquista', meta });
  for (const capitulo of itens(capitulos)) {
    registrar(refsListas, capitulo.listas, { tipo: 'Roteiro', capitulo });
    for (const passo of itens(capitulo.passos)) registrar(refsItens, passo.itens, { tipo: 'Roteiro', capitulo, passo });
  }
  for (const regiao of itens(objetoOuVazio(mapa).regioes)) {
    for (const ponto of itens(regiao.marcadores)) {
      const ref: Referencia = { tipo: 'Mapa', regiao, ponto };
      registrar(refsItens, ponto.itens, ref);
      const guia = objetoOuVazio(ponto.guia);
      registrar(refsListas, guia.listas, ref);
      registrar(refsItens, guia.itens, ref);
    }
  }
  return { refsListas, refsItens };
}

export function indexarChecklist(p: ProjetoDeGuia, refs?: ReturnType<typeof indexarReferencias>) {
  const ficha = fichaDe(p.rascunho);
  const listas = listasDe(p);
  const edicoes = itens(ficha.edicoes);
  const originais = p.original ? fichaDe(p.original) : {};
  const publicadas = indexar(itens(originais.listas)).porId;
  const publicados = indexar(itens(originais.listas).flatMap(l => itens(l.itens))).porId;
  const indiceListas = indexar(listas);
  const indiceItens = indexar(listas.flatMap(l => itens(l.itens)));
  const { refsListas, refsItens } = refs ?? indexarReferencias(ficha.conquistas, ficha.capitulos, p.rascunho.mapa?.mapa);
  const referencias = (lista: ObjetoJson, item?: ObjetoJson) => item
    ? refsItens.get(item.id) ?? []
    : [...new Set([...(refsListas.get(lista.id) ?? []), ...itens(lista.itens).flatMap(v => refsItens.get(v.id) ?? [])])];

  function problemaItem(item: ObjetoJson) {
    if (!ehIdentificador(item.id)) return 'ID inválido';
    if (indiceItens.repetidos.has(item.id)) return 'ID duplicado na ficha';
    if (!ehTexto(item.texto)) return 'Texto pendente';
  }

  function problemaLista(lista: ObjetoJson) {
    if (!ehIdentificador(lista.id)) return 'ID inválido';
    if (indiceListas.repetidos.has(lista.id)) return 'ID duplicado';
    if (!ehTexto(lista.titulo)) return 'Título pendente';
    if (!itens(lista.itens).length) return 'Adicione itens';
    if (!Array.isArray(lista.itens) || lista.itens.length !== itens(lista.itens).length || itens(lista.itens).some(problemaItem)) {
      return 'Revise os itens';
    }
    const aplicaveis = ids(lista.edicoes);
    if (lista.edicoes !== undefined && (!Array.isArray(lista.edicoes) || !aplicaveis.length ||
      new Set(aplicaveis).size !== lista.edicoes.length || aplicaveis.some(id => !edicoes.some(e => e.id === id)))) {
      return 'Revise as edições';
    }
    if (refsListas.get(lista.id)?.some(r => r.tipo === 'Conquista' && edicoesAusentes(edicoes, lista, r.meta).length)) {
      return 'Conquista com edição incompatível';
    }
  }

  function bloqueio(lista: ObjetoJson, item?: ObjetoJson) {
    if (item ? publicados.has(item.id) : publicadas.has(lista.id) || itens(lista.itens).some(v => publicados.has(v.id))) {
      return 'Identidade importada. Preserve o registro e sua lista de origem.';
    }
    if (!item && lista.itens !== undefined && (!Array.isArray(lista.itens) || lista.itens.length !== itens(lista.itens).length)) {
      return 'Revise a estrutura dos itens antes de excluir a lista.';
    }
    if (indiceListas.repetidos.has(lista.id) || (item ? [item] : itens(lista.itens)).some(v => indiceItens.repetidos.has(v.id))) {
      return 'Resolva os IDs duplicados antes de alterar a estrutura.';
    }
    if (referencias(lista, item).length) return 'Resolva as referências indicadas antes de remover ou transferir.';
    if (p.rascunho.catalogo?.mapa && !p.rascunho.mapa) {
      return 'Importe o mapa anunciado no catálogo para conferir os marcadores.';
    }
  }

  return {
    listas, edicoes, publicadas, publicados, referencias, refsListas, problemaLista, problemaItem, bloqueio,
    idsListas: new Set([...indiceListas.porId.keys(), ...publicadas.keys(), ...refsListas.keys()]),
    idsItens: new Set([...indiceItens.porId.keys(), ...publicados.keys(), ...refsItens.keys()]),
  };
}

export type IndiceChecklist = ReturnType<typeof indexarChecklist>;

function brutos(valor: Json | undefined): Json[] {
  if (valor === undefined) return [];
  if (!Array.isArray(valor)) throw new Error('Corrija a estrutura da lista antes de editar.');
  return valor;
}

export function salvarChecklist(p: ProjetoDeGuia, listas: Json[]) {
  return alterarGeral(p, 'ficha', { listas });
}

function atualizar(p: ProjetoDeGuia, lista: ObjetoJson, nova?: ObjetoJson) {
  return salvarChecklist(p, substituir(brutos(fichaDe(p.rascunho).listas), lista, nova));
}

type CamposLista = {
  titulo?: string; colecionaveis?: boolean; edicoes?: string[];
};

export function prepararLista(p: ProjetoDeGuia, indice: IndiceChecklist, lista: ObjetoJson, campos: CamposLista) {
  if (Object.keys(campos).some(campo => !['titulo', 'colecionaveis', 'edicoes'].includes(campo))) {
    throw new Error('Preserve a identidade da lista e edite os itens individualmente.');
  }
  const nova = alterarCampos(lista, campos);
  if ('edicoes' in campos) {
    const original = indice.publicadas.get(lista.id);
    const publicadas = p.original ? itens(fichaDe(p.original).edicoes) : [];
    if (original && publicadas.some(e => aplica(original, e) && !aplica(nova, e))) {
      throw new Error('Preserve as edições publicadas desta lista.');
    }
    if (campos.edicoes?.some(id => !indice.edicoes.some(e => e.id === id)) ||
      new Set(campos.edicoes).size !== (campos.edicoes?.length ?? 0)) {
      throw new Error('Selecione edições existentes e distintas.');
    }
    for (const ref of indice.referencias(lista)) {
      if (ref.tipo !== 'Conquista') continue;
      const ausentes = edicoesAusentes(indice.edicoes, nova, ref.meta);
      if (ausentes.length) throw new Error(nome(ref.meta) + ' precisa desta lista em ' + ausentes.map(nome).join(', ') + '.');
    }
  }
  return nova;
}

export function alterarLista(p: ProjetoDeGuia, lista: ObjetoJson, campos: CamposLista) {
  return atualizar(p, lista, prepararLista(p, indexarChecklist(p), lista, campos));
}

export function marcarColecionaveis(p: ProjetoDeGuia, selecao: Set<number>, valor: boolean) {
  const indice = indexarChecklist(p);
  const listas = brutos(fichaDe(p.rascunho).listas);
  if (listas.length !== indice.listas.length) throw new Error('Revise a estrutura das listas.');
  const novas = indice.listas.map(l => {
    if (!selecao.has(chave(l)) || !!l.colecionaveis === valor) return l;
    return manterChave(l, prepararLista(p, indice, l, { colecionaveis: valor }));
  });
  return novas.some((l, i) => l !== listas[i]) ? salvarChecklist(p, novas) : p;
}

export function alterarItem(p: ProjetoDeGuia, lista: ObjetoJson, item: ObjetoJson, valor: string) {
  return atualizar(p, lista, { ...lista, itens: substituir(brutos(lista.itens), item, { ...item, texto: valor }) });
}

export function reordenarChecklist(p: ProjetoDeGuia, de: number, para: number, lista?: ObjetoJson) {
  if (lista) return atualizar(p, lista, { ...lista, itens: mover(brutos(lista.itens), de, para) });
  return salvarChecklist(p, mover(brutos(fichaDe(p.rascunho).listas), de, para));
}

export function removerChecklist(p: ProjetoDeGuia, lista: ObjetoJson, item?: ObjetoJson) {
  const motivo = indexarChecklist(p).bloqueio(lista, item);
  if (motivo) throw new Error(motivo);
  if (!item) return atualizar(p, lista);
  return atualizar(p, lista, { ...lista, itens: substituir(brutos(lista.itens), item) });
}

export function transferirItem(p: ProjetoDeGuia, lista: ObjetoJson, item: ObjetoJson, destino: ObjetoJson) {
  const indice = indexarChecklist(p);
  const motivo = indice.bloqueio(lista, item);
  if (motivo) throw new Error(motivo);
  if (lista === destino || !ehIdentificador(item.id) || !ehIdentificador(destino.id) ||
    indice.listas.filter(l => l.id === destino.id).length !== 1) throw new Error('Escolha outra lista com ID válido.');
  if (destino.edicoes !== undefined && (!Array.isArray(destino.edicoes) || !destino.edicoes.length ||
    new Set(destino.edicoes).size !== destino.edicoes.length ||
    destino.edicoes.some(id => !indice.edicoes.some(e => e.id === id)))) {
    throw new Error('Revise as edições da lista de destino antes de transferir.');
  }
  const origem = { ...lista, itens: substituir(brutos(lista.itens), item) };
  const listas = substituir(brutos(fichaDe(p.rascunho).listas), lista, origem);
  return salvarChecklist(p, substituir(listas, destino, { ...destino, itens: [...brutos(destino.itens), item] }));
}

function gerarItens(usados: Set<Json>, registros: ObjetoJson[]): (ObjetoJson & { id: string })[] {
  return registros.map(item => {
    const id = gerarId(texto(item.texto), usados);
    usados.add(id);
    return { ...item, id };
  });
}

export function criarLista(p: ProjetoDeGuia, titulo: string, copia?: ObjetoJson) {
  if (!ehTexto(titulo)) throw new Error('Informe o título da lista.');
  const indice = indexarChecklist(p);
  const id = gerarId(titulo, indice.idsListas);
  const originais = itens(copia?.itens);
  if (copia && originais.length !== brutos(copia.itens).length) throw new Error('Revise os itens antes de duplicar.');
  const lista = { ...copia, id, titulo: titulo.trim(), itens: gerarItens(indice.idsItens, originais) };
  return { projeto: salvarChecklist(p, [...brutos(fichaDe(p.rascunho).listas), lista]), lista };
}

export function preverItens(indice: IndiceChecklist, lista: ObjetoJson, entrada: string) {
  const linhas = entrada.split(/\r\n?|\n/).map(linha => linha.trim()).filter(Boolean);
  const usados = new Set(indice.idsItens);
  const registros = gerarItens(usados, linhas.map(texto => ({ texto })));
  const existentes = new Set(itens(lista.itens).map(v => normalizar(texto(v.texto).trim())));
  const repeticoes = new Map<string, number>();
  for (const linha of linhas) {
    const chave = normalizar(linha);
    repeticoes.set(chave, (repeticoes.get(chave) ?? 0) + 1);
  }
  return registros.map((item, i) => {
    const chave = normalizar(linhas[i]);
    return { item, repetido: existentes.has(chave) || (repeticoes.get(chave) ?? 0) > 1 };
  });
}

export function adicionarItens(p: ProjetoDeGuia, lista: ObjetoJson, entrada: string, copia?: ObjetoJson) {
  const indice = indexarChecklist(p);
  const novos = copia ? gerarItens(indice.idsItens, [copia]) : preverItens(indice, lista, entrada).map(v => v.item);
  if (!novos.length) throw new Error('Informe ao menos um item.');
  const projeto = atualizar(p, lista, { ...lista, itens: [...brutos(lista.itens), ...novos] });
  return { projeto, item: novos[0] };
}

export function vincularLista(p: ProjetoDeGuia, lista: ObjetoJson, meta: ObjetoJson) {
  const id = texto(lista.id);
  const atuais = ids(meta.listas);
  if (!ehIdentificador(id) || listasDe(p).filter(l => l.id === id).length !== 1) throw new Error('Confira o ID da lista.');
  if (atuais.length !== brutos(meta.listas).length) throw new Error('Revise os vínculos na conquista.');
  const novas = atuais.includes(id) ? atuais.filter(v => v !== id) : [...atuais, id];
  return guardarRegistro(p, 'conquistas', meta, { listas: novas.length ? novas : undefined });
}
