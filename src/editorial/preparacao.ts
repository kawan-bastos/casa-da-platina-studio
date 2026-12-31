import { alterarCampos, alterarGeral, fichaDe, objetoOuVazio, type Campos } from './editores.ts';
import type { Json, ObjetoJson } from './json.ts';
import type { ProjetoDeGuia } from './projeto.ts';

export type Grupo = 'blocos' | 'plano';
export const preparacaoDe = (p: ProjetoDeGuia) => objetoOuVazio(fichaDe(p.rascunho).preparacao);

// Chaves de seleção por sessão, sem alterar os objetos exportados.
const chaves = new WeakMap<ObjetoJson, number>();
let proxima = 0;
export function chave(item: ObjetoJson) {
  if (!chaves.has(item)) chaves.set(item, ++proxima);
  return chaves.get(item)!;
}

export function manterChave(anterior: ObjetoJson, novo: ObjetoJson) {
  chaves.set(novo, chave(anterior));
  return novo;
}

export function substituir(lista: Json[], anterior: ObjetoJson, novo?: ObjetoJson) {
  const i = lista.indexOf(anterior);
  if (i < 0) throw new Error('Selecione o registro atual.');
  const copia = lista.slice();
  if (novo) {
    copia[i] = manterChave(anterior, novo);
  } else copia.splice(i, 1);
  return copia;
}

export function alterarPreparacao(p: ProjetoDeGuia, campos: Campos) {
  return alterarGeral(p, 'ficha', { preparacao: alterarCampos(preparacaoDe(p), campos) });
}

export function mover<T>(lista: T[], de: number, para: number) {
  if (![de, para].every(i => Number.isInteger(i) && i >= 0 && i < lista.length)) {
    throw new Error('Escolha uma posição válida na mesma lista.');
  }
  const nova = lista.slice();
  nova.splice(para, 0, ...nova.splice(de, 1));
  return nova;
}

export function guardarBloco(p: ProjetoDeGuia, grupo: Grupo, anterior: ObjetoJson | undefined, campos?: Campos) {
  const bruto = preparacaoDe(p)[grupo];
  let lista: Json[] = Array.isArray(bruto) ? bruto : [];
  if (campos) {
    const bloco = alterarCampos(anterior ?? { titulo: '', paragrafos: [''] }, campos);
    if (grupo === 'plano' && bloco.grupo !== undefined) throw new Error('Use acompanhamento apenas na preparação.');
    lista = anterior ? substituir(lista, anterior, bloco) : [...lista, bloco];
  } else if (anterior) lista = substituir(lista, anterior);
  return alterarPreparacao(p, { [grupo]: grupo === 'plano' && !lista.length ? undefined : lista });
}

export function duplicarBloco(p: ProjetoDeGuia, grupo: Grupo, bloco: ObjetoJson) {
  return guardarBloco(p, grupo, undefined, { ...bloco, titulo: bloco.titulo + ' (cópia)' });
}

export function moverBloco(p: ProjetoDeGuia, grupo: Grupo, de: number, para: number) {
  const lista = preparacaoDe(p)[grupo];
  if (!Array.isArray(lista)) throw new Error('Selecione um bloco.');
  return alterarPreparacao(p, { [grupo]: mover(lista, de, para) });
}
