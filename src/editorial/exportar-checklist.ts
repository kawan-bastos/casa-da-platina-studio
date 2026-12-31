import { indexarChecklist, type Referencia } from './checklist.ts';
import { aplica, fichaDe, ids, itens, nome, objetoOuVazio, texto } from './editores.ts';
import { campos, jogo } from './exportar-roteiro.ts';
import { camposLista, lerChecklist } from './intercambio-checklist.ts';
import { camposFonte, escreverIntercambio } from './intercambio-roteiro.ts';
import type { ObjetoJson } from './json.ts';
import { mapaDe } from './mapas.ts';
import type { ProjetoDeGuia } from './projeto.ts';
import { chave } from './roteiro.ts';

export type EscopoChecklist = { selecao?: Set<number>; edicao?: string; expansao?: string; fontes?: boolean };

function corresponde(ref: Referencia, expansao: ObjetoJson) {
  if (ref.tipo === 'Conquista') return ref.meta.expansao === expansao.id;
  if (ref.tipo === 'Roteiro') return ref.capitulo.expansao === expansao.id;
  return ref.ponto.expansao === expansao.id || ref.ponto.expansao === expansao.titulo;
}

export function exportarChecklist(p: ProjetoDeGuia, escopo: EscopoChecklist) {
  const ficha = fichaDe(p.rascunho);
  const indice = indexarChecklist(p);
  const edicao = indice.edicoes.find(e => e.id === escopo.edicao);
  const expansao = itens(ficha.expansoes).find(e => e.id === escopo.expansao);
  if (escopo.edicao && !edicao || escopo.expansao && !expansao) throw new Error('Confira o filtro de edição ou expansão.');
  const listas: ObjetoJson[] = [];
  const idsListas = new Set<string>();
  const idsItens = new Set<string>();
  const avisos: string[] = [];
  for (const l of indice.listas) {
    if (edicao && !aplica(l, edicao)) continue;
    const inteira = !escopo.selecao || escopo.selecao.has(chave(l));
    const incluirTodos = !expansao || indice.refsListas.get(l.id)?.some(r => corresponde(r, expansao));
    const filhos = itens(l.itens).filter(v => (inteira || escopo.selecao?.has(chave(v))) &&
      (!expansao || incluirTodos || indice.referencias(l, v).some(r => corresponde(r, expansao))));
    if (!filhos.length && (!inteira || !incluirTodos)) continue;
    const problema = indice.problemaLista(l);
    if (problema) throw new Error(nome(l) + ' · ' + problema);
    listas.push({ id: l.id, ...campos(l, camposLista), edicoes: l.edicoes ?? 'todas',
      itens: filhos.map(v => campos(v, ['id', 'texto'])) });
    idsListas.add(texto(l.id));
    for (const v of filhos) idsItens.add(texto(v.id));
  }
  if (!listas.length) throw new Error('Nenhum registro corresponde à seleção e aos filtros.');
  const conquistas: ObjetoJson[] = [];
  const capitulos: ObjetoJson[] = [];
  const passos: ObjetoJson[] = [];
  const marcadores: ObjetoJson[] = [];
  const selecionarListas = (r: ObjetoJson) => ids(r.listas).filter(id => idsListas.has(id));
  const selecionarItens = (r: ObjetoJson) => ids(r.itens).filter(id => idsItens.has(id));
  for (const meta of itens(ficha.conquistas)) {
    const refs = selecionarListas(meta);
    if (refs.length) conquistas.push({ id: meta.id, listas: refs });
  }
  for (const c of itens(ficha.capitulos)) {
    const refs = selecionarListas(c);
    if (refs.length) capitulos.push({ id: c.id, listas: refs });
    for (const passo of itens(c.passos)) {
      const objetivos = selecionarItens(passo);
      if (!objetivos.length) continue;
      if (passo.id === undefined) avisos.push(nome(c) + ' · ' + nome(passo) + ' · Etapa sem ID. Vínculo omitido.');
      else passos.push({ capitulo: c.id, id: passo.id, itens: objetivos });
    }
  }
  for (const regiao of itens(mapaDe(p).regioes)) {
    for (const ponto of itens(regiao.marcadores)) {
      const objetivos = selecionarItens(ponto);
      const guia = objetoOuVazio(ponto.guia);
      if (selecionarListas(guia).length || selecionarItens(guia).length) {
        avisos.push(nome(ponto) + ' · Vínculos de guia em mapa avançado disponíveis no contexto editorial.');
      }
      if (objetivos.length) marcadores.push({ regiao: regiao.identificador, identificador: ponto.identificador, itens: objetivos });
    }
  }
  const fontes = escopo.fontes ? itens(ficha.fontes).filter(f => f.grupo === 'jogo').map(f => campos(f, camposFonte)) : [];
  const conteudo = escreverIntercambio({ formato: 'checklist', versao: 1, jogo: jogo(p), listas,
    conquistas, capitulos, passos, marcadores, fontes });
  lerChecklist(conteudo);
  return { conteudo, avisos };
}
