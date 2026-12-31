import { alvoDoCapituloDoGuiaOficial, alvoDoPassoDoGuiaOficial } from '../contrato-dos-guias/ancoras.ts';
import { validarPublicacaoDeGuia } from '../contrato-dos-guias/publicacao.ts';
import { ehIdentificador, ehTexto, temTextos } from '../validacao-do-guia-online.ts';
import { alterarCampos, alterarGeral, fichaDe, guardarRegistro, ids, itens, nome, objetoOuVazio, sugerirId, texto, type Campos } from './editores.ts';
import type { Json, ObjetoJson } from './json.ts';
import { chave, mover, substituir } from './preparacao.ts';
import type { ProjetoDeGuia } from './projeto.ts';

export { chave } from './preparacao.ts';

export const capitulosDe = (p: ProjetoDeGuia) => itens(fichaDe(p.rascunho).capitulos);
export const passosDe = (c: ObjetoJson) => itens(c.passos);
export const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function buscarRoteiro(capitulos: ObjetoJson[], busca: string) {
  const termo = normalizar(busca.trim());
  const resultados: { capitulo: ObjetoJson; passo?: ObjetoJson; trecho: string }[] = [];
  if (!termo) return resultados;
  for (const capitulo of capitulos) {
    const trecho = [capitulo.titulo, capitulo.local, capitulo.aviso].find(v => normalizar(texto(v)).includes(termo));
    if (trecho) resultados.push({ capitulo, trecho: texto(trecho) });
    for (const passo of passosDe(capitulo)) {
      const trecho = [passo.titulo, passo.onde, passo.aviso, passo.conferir, ...ids(passo.instrucoes)]
        .find(v => normalizar(texto(v)).includes(termo));
      if (trecho) resultados.push({ capitulo, passo, trecho: texto(trecho) });
    }
  }
  return resultados;
}

export function pendencia(item: ObjetoJson, etapa: boolean) {
  if (!ehTexto(item.titulo)) return 'Título pendente';
  if (!ehTexto(item[etapa ? 'onde' : 'local'])) return 'Local pendente';
  if (!etapa) return passosDe(item).length ? undefined : 'Sem etapas';
  if (!temTextos(item.instrucoes)) return 'Instruções pendentes';
  if (!ehTexto(item.conferir)) return 'Conferência pendente';
}

export function referencias(p: ProjetoDeGuia, c: ObjetoJson, passo?: ObjetoJson) {
  const ficha = fichaDe(p.rascunho);
  const metas = itens(ficha.conquistas).filter(m => m.capitulo === c.id);
  const conquistas = metas.filter(m => !passo || passo.id && ids(m.passos).includes(texto(passo.id)));
  const legadas = passo && (!passo.id || p.passosIdentificados?.includes(c.id + '/' + passo.id))
    ? metas.filter(m => m.passos === undefined) : [];
  const mapa = objetoOuVazio(p.rascunho.mapa?.mapa);
  const pontos = itens(mapa.regioes).flatMap(r => itens(r.marcadores));
  const nomes = new Map(pontos.map(pt => [pt.identificador, texto(pt.titulo)]));
  const marcadores: string[] = [];
  const pontosVinculados: ObjetoJson[] = [];
  for (const ponto of pontos) {
    const motivos: string[] = [];
    const corresponde = (v: ObjetoJson) => v.capitulo === c.id && (!passo || passo.id && v.passo === passo.id);
    if (corresponde(ponto)) motivos.push(ponto.passo ? 'etapa' : 'capítulo');
    if (itens(ponto.passosRelacionados).some(corresponde)) motivos.push('etapa relacionada');
    if (!passo && objetoOuVazio(ponto.spoiler).revelar_na_etapa === c.id) motivos.push('revelação de spoiler');
    if (motivos.length) {
      pontosVinculados.push(ponto);
      const destinos = ids(ponto.destinosNoMapa).map(id => nomes.get(id) || id);
      marcadores.push([texto(ponto.titulo), ...motivos, ...destinos.map(d => 'destino ' + d)].join(' · '));
    }
  }
  return { conquistas, legadas, marcadores, pontosVinculados };
}

export function publicado(p: ProjetoDeGuia, c: ObjetoJson, passo?: ObjetoJson) {
  const original = p.original && itens(fichaDe(p.original).capitulos).find(v => v.id === c.id);
  if (!original) return false;
  if (!passo) return true;
  return !passo.id || passosDe(original).some(v => v.id === passo.id)
    || !!p.passosIdentificados?.includes(c.id + '/' + passo.id);
}

export function impedimento(p: ProjetoDeGuia, c: ObjetoJson, passo?: ObjetoJson, refs = referencias(p, c, passo)) {
  const { conquistas, legadas, marcadores } = refs;
  const motivos = [...conquistas.map(nome), ...legadas.map(nome), ...marcadores];
  if (publicado(p, c, passo)) motivos.unshift('Identidade importada');
  if (motivos.length) return motivos.join(' · ');
}

function listaBruta(valor: Json | undefined) {
  return Array.isArray(valor) ? valor : [];
}

function atualizarCapitulos(p: ProjetoDeGuia, lista: Json[]) {
  return alterarGeral(p, 'ficha', { capitulos: lista });
}

export function conferirAncoras(p: ProjetoDeGuia) {
  const { catalogo, guia, mapa } = p.rascunho;
  const resultado = validarPublicacaoDeGuia(catalogo, guia, mapa);
  if (!resultado.valido && resultado.problema.codigo === 'id_duplicado' && resultado.problema.caminho.startsWith('/ficha/capitulos/')) {
    throw new Error(resultado.problema.mensagem);
  }
  // O primeiro erro oficial pode ser anterior à conferência de destinos em rascunhos.
  const capitulos = capitulosDe(p).filter(c => c.id !== undefined);
  const alvos = new Set(capitulos.map(c => alvoDoCapituloDoGuiaOficial(texto(c.id))));
  if (alvos.size !== capitulos.length) throw new Error('ID de capítulo repetido.');
  for (const c of capitulos) {
    for (const passo of passosDe(c)) {
      if (!passo.id) continue;
      const alvo = alvoDoPassoDoGuiaOficial(texto(c.id), texto(passo.id));
      if (alvos.has(alvo)) throw new Error('Âncora em conflito: ' + alvo);
      alvos.add(alvo);
    }
  }
  return p;
}

export function criarCapitulo(p: ProjetoDeGuia, titulo: string, copia?: ObjetoJson) {
  const lista = listaBruta(fichaDe(p.rascunho).capitulos);
  const id = sugerirId(titulo, capitulosDe(p));
  const passos: ObjetoJson[] = [];
  if (copia) {
    const originais = passosDe(copia);
    if (!Array.isArray(copia.passos) || originais.length !== copia.passos.length) {
      throw new Error('Corrija a estrutura de etapas antes de duplicar.');
    }
    const usados = [...originais];
    for (const passo of originais) {
      const novo = alterarCampos(passo, { id: sugerirId(texto(passo.titulo), usados), itens: undefined });
      passos.push(novo);
      usados.push(novo);
    }
  }
  const capitulo = alterarCampos(copia ?? { local: '' }, { id, titulo, passos, listas: undefined });
  return conferirAncoras(atualizarCapitulos(p, [...lista, capitulo]));
}

export function alterarCapitulo(p: ProjetoDeGuia, c: ObjetoJson, campos: Campos) {
  if ('id' in campos || 'passos' in campos) throw new Error('Preserve a identidade e use as operações de etapa.');
  const ficha = fichaDe(p.rascunho);
  if (campos.expansao && !itens(ficha.expansoes).some(e => e.id === campos.expansao)) throw new Error('Escolha uma expansão existente.');
  if (campos.listas) conferirChecklist(campos.listas, c.listas, itens(ficha.listas));
  const lista = substituir(listaBruta(ficha.capitulos), c, alterarCampos(c, campos));
  return atualizarCapitulos(p, lista);
}

function atualizarPassos(p: ProjetoDeGuia, c: ObjetoJson, passos: Json[]) {
  const lista = substituir(listaBruta(fichaDe(p.rascunho).capitulos), c, { ...c, passos });
  return atualizarCapitulos(p, lista);
}

export function criarPasso(p: ProjetoDeGuia, c: ObjetoJson, titulo: string, copia?: ObjetoJson) {
  const id = sugerirId(titulo, passosDe(c));
  const passo = alterarCampos(copia ?? { onde: '', instrucoes: [''], conferir: '' }, { titulo, id, itens: undefined });
  return conferirAncoras(atualizarPassos(p, c, [...listaBruta(c.passos), passo]));
}

export function alterarPasso(p: ProjetoDeGuia, c: ObjetoJson, passo: ObjetoJson, campos: Campos) {
  if ('id' in campos) throw new Error('Preserve o ID da etapa.');
  if (campos.itens) {
    const listas = itens(fichaDe(p.rascunho).listas);
    conferirChecklist(campos.itens, passo.itens, listas.flatMap(l => itens(l.itens)));
  }
  return atualizarPassos(p, c, substituir(listaBruta(c.passos), passo, alterarCampos(passo, campos)));
}

function conferirChecklist(valores: Json, anterior: Json | undefined, opcoes: ObjetoJson[]) {
  const disponiveis = new Set(opcoes.map(v => v.id));
  const antigos = ids(anterior);
  if (!Array.isArray(valores) || !valores.length || new Set(valores).size !== valores.length ||
    valores.some(v => !ehIdentificador(v) || !disponiveis.has(v) && !antigos.includes(v))) {
    throw new Error('Selecione referências existentes e distintas.');
  }
}

export function identificarPasso(p: ProjetoDeGuia, c: ObjetoJson, passo: ObjetoJson, id: string) {
  if (passo.id !== undefined || !ehIdentificador(id)) throw new Error('Use um ID válido apenas em etapa sem identificador.');
  if (passosDe(c).some(v => v.id === id)) throw new Error('ID já usado neste capítulo.');
  const passos = substituir(listaBruta(c.passos), passo, { ...passo, id });
  const novo = conferirAncoras(atualizarPassos(p, c, passos));
  return publicado(p, c, passo)
    ? { ...novo, passosIdentificados: [...(p.passosIdentificados ?? []), c.id + '/' + id] }
    : novo;
}

export function reorganizar(p: ProjetoDeGuia, c: ObjetoJson | undefined, de: number, para: number) {
  return c ? atualizarPassos(p, c, mover(listaBruta(c.passos), de, para))
    : atualizarCapitulos(p, mover(listaBruta(fichaDe(p.rascunho).capitulos), de, para));
}

export function acrescentarAviso(p: ProjetoDeGuia, selecao: Set<number>, aviso: string) {
  if (!ehTexto(aviso)) throw new Error('Escreva o aviso.');
  let novo = p;
  for (const c of capitulosDe(p)) {
    const atual = capitulosDe(novo).find(v => chave(v) === chave(c))!;
    if (selecao.has(chave(c)) && c.aviso === undefined) novo = alterarCapitulo(novo, atual, { aviso });
    for (const passo of passosDe(c)) {
      if (!selecao.has(chave(passo)) || passo.aviso !== undefined) continue;
      const capitulo = capitulosDe(novo).find(v => chave(v) === chave(c))!;
      novo = alterarPasso(novo, capitulo, passo, { aviso });
    }
  }
  if (novo === p) throw new Error('Os registros selecionados já têm avisos.');
  return novo;
}

export function removerDoRoteiro(p: ProjetoDeGuia, c: ObjetoJson, passo?: ObjetoJson) {
  const bloqueio = impedimento(p, c, passo);
  if (bloqueio) throw new Error('Remoção bloqueada. ' + bloqueio);
  return passo ? atualizarPassos(p, c, substituir(listaBruta(c.passos), passo))
    : atualizarCapitulos(p, substituir(listaBruta(fichaDe(p.rascunho).capitulos), c));
}

export function transferirPasso(p: ProjetoDeGuia, c: ObjetoJson, passo: ObjetoJson, destino: ObjetoJson) {
  const bloqueio = impedimento(p, c, passo);
  if (bloqueio || ids(passo.itens).length) throw new Error('Transferência bloqueada. ' + (bloqueio || 'Desvincule os itens.'));
  if (c === destino) throw new Error('Escolha outro capítulo.');
  const semPasso = atualizarPassos(p, c, substituir(listaBruta(c.passos), passo));
  return conferirAncoras(atualizarPassos(semPasso, destino, [...listaBruta(destino.passos), passo]));
}

export function vincularConquista(p: ProjetoDeGuia, meta: ObjetoJson, c: ObjetoJson, passo?: ObjetoJson) {
  if (!capitulosDe(p).includes(c)) throw new Error('Selecione o capítulo atual.');
  const vinculada = meta.capitulo === c.id;
  if (!passo) return guardarRegistro(p, 'conquistas', meta, { capitulo: vinculada ? undefined : c.id });
  if (!vinculada || !ehIdentificador(passo.id) || !passosDe(c).includes(passo)) {
    throw new Error('Escolha uma etapa identificada do capítulo da conquista.');
  }
  const atuais = ids(meta.passos);
  const id = passo.id;
  const passos = atuais.includes(id) ? atuais.filter(v => v !== id) : [...atuais, id];
  return guardarRegistro(p, 'conquistas', meta, { passos: passos.length ? passos : undefined });
}
