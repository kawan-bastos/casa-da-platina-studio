import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { destino } from './biblioteca.ts';
import { fichaDe, ids, itens, nome, objetoOuVazio, texto } from './editores.ts';
import { camposCapitulo, camposEtapa, camposFonte, camposFoto, camposVideo, escreverIntercambio, problemasDoRegistro } from './intercambio-roteiro.ts';
import { objeto, type ObjetoJson } from './json.ts';
import { mapaDe } from './mapas.ts';
import { identificarGuia, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';
import { capitulosDe, chave, passosDe } from './roteiro.ts';

export function campos(item: ObjetoJson, nomes: string[]) {
  const saida: ObjetoJson = {};
  for (const campo of nomes) if (item[campo] !== undefined) saida[campo] = item[campo];
  return saida;
}

function inventario(item: ObjetoJson, nomes: string[]) {
  const saida = campos(item, nomes);
  for (const [campo, valor] of Object.entries(saida)) {
    if (Array.isArray(valor)) saida[campo] = valor.filter(ehIdentificador);
    else if (objeto(valor) || valor === null) delete saida[campo];
  }
  return saida;
}

export function jogo(projeto: ProjetoDeGuia) {
  const id = identificarGuia(projeto);
  if (!id) throw new Error('Defina o ID do jogo antes de exportar.');
  const titulo = projeto.rascunho.catalogo?.titulo;
  return { id, ...(ehTexto(titulo) && { titulo }) };
}

function identidade(item: ObjetoJson, indice: number): ObjetoJson {
  if (item.id === undefined) return { legado: indice + 1 };
  if (!ehIdentificador(item.id)) throw new Error('Corrija o ID de ' + nome(item) + '.');
  return { id: item.id };
}

export function exportarRoteiro(projeto: ProjetoDeGuia, selecao?: Set<number>) {
  const ficha = fichaDe(projeto.rascunho);
  const avisos: string[] = [];
  const capitulos: ObjetoJson[] = [];
  const escolhidos = new Map<string, Set<string>>();
  const locais = new Map(projeto.biblioteca?.flatMap(m => 'dados' in m ? [[m.referencia, m] as const] : []));
  for (const [i, c] of capitulosDe(projeto).entries()) {
    const inteiro = !selecao || selecao.has(chave(c));
    const passos: ObjetoJson[] = [];
    for (const [j, etapa] of passosDe(c).entries()) {
      if (!inteiro && !selecao?.has(chave(etapa))) continue;
      const passo: ObjetoJson = { ...identidade(etapa, j), ...campos(etapa, camposEtapa) };
      if (objeto(passo.video)) passo.video = campos(passo.video, camposVideo);
      if (objeto(passo.foto)) {
        const foto = campos(passo.foto, camposFoto);
        const local = locais.get(texto(foto.imagem));
        const alvo = local && destino(projeto, local);
        if (local && !alvo?.pronto) {
          delete passo.foto;
          avisos.push(nome(etapa) + ' · Imagem local pendente omitida.');
        } else passo.foto = alvo ? { ...foto, imagem: alvo.url } : foto;
      }
      const erros = problemasDoRegistro(passo, true);
      if (erros.length) throw new Error(nome(c) + ' / ' + nome(etapa) + ' · ' + erros.join(' '));
      passos.push(passo);
    }
    if (!inteiro && !passos.length) continue;
    const capitulo: ObjetoJson = { ...identidade(c, i), ...campos(c, camposCapitulo), passos };
    const erros = problemasDoRegistro(capitulo, false);
    if (erros.length || !passos.length) throw new Error(nome(c) + ' · ' + (erros.join(' ') || 'Inclua ao menos uma etapa.'));
    const idsEtapas = passos.map(p => texto(p.id)).filter(Boolean);
    if (new Set(idsEtapas).size !== idsEtapas.length || escolhidos.has(texto(c.id))) {
      throw new Error('Resolva os IDs repetidos em ' + nome(c) + '.');
    }
    if (capitulo.id) escolhidos.set(texto(c.id), new Set(idsEtapas));
    capitulos.push(capitulo);
  }
  if (!capitulos.length) throw new Error('Selecione capítulos ou etapas para exportar.');
  const conquistas: ObjetoJson[] = [];
  for (const meta of itens(ficha.conquistas)) {
    const etapas = escolhidos.get(texto(meta.capitulo));
    if (!etapas) continue;
    const passos = ids(meta.passos).filter(id => etapas.has(id));
    if (meta.passos !== undefined && !passos.length) continue;
    if (!ehIdentificador(meta.id) || new Set(passos).size !== passos.length) throw new Error('Confira os vínculos de ' + nome(meta) + '.');
    conquistas.push({ id: meta.id, capitulo: meta.capitulo, ...(passos.length && { passos }) });
  }
  const marcadores: ObjetoJson[] = [];
  for (const regiao of itens(mapaDe(projeto).regioes)) {
    for (const ponto of itens(regiao.marcadores)) {
      for (const ref of [ponto, ...itens(ponto.passosRelacionados)]) {
        const etapas = escolhidos.get(texto(ref.capitulo));
        if (!etapas || ref.passo !== undefined && !etapas.has(texto(ref.passo))) continue;
        if (!ehIdentificador(ponto.identificador) || !ehIdentificador(regiao.identificador)) throw new Error('Confira a identidade de ' + nome(ponto) + '.');
        marcadores.push({ identificador: ponto.identificador, regiao: regiao.identificador, ...campos(ref, ['capitulo', 'passo']) });
      }
    }
  }
  const fontes = itens(ficha.fontes).filter(f => f.grupo === 'roteiro').map(f => campos(f, camposFonte));
  if (fontes.some(f => !ehTexto(f.titulo) || !enderecoDeFonte(f.endereco) || f.provedor !== undefined && !ehTexto(f.provedor))) {
    throw new Error('Corrija as fontes de roteiro antes de exportar.');
  }
  const conteudo = escreverIntercambio({ formato: 'roteiro', versao: 1, jogo: jogo(projeto), capitulos, conquistas, marcadores, fontes });
  return { conteudo, avisos };
}

export function contextoEditorial(projeto: ProjetoDeGuia) {
  const ficha = fichaDe(projeto.rascunho);
  const edicoes = itens(ficha.edicoes).map(e => inventario(e, ['id', 'rotulo', 'plataforma', 'platina']));
  const expansoes = itens(ficha.expansoes).map(e => inventario(e, ['id', 'titulo']));
  const conquistas = itens(ficha.conquistas).map(m => inventario(m,
    ['id', 'titulo', 'descricao', 'oculta', 'edicoes', 'expansao', 'capitulo', 'passos', 'listas', 'grau', 'gamerscore']));
  const capitulos = capitulosDe(projeto).map((c, i) => ({
    ...identidade(c, i), ...inventario(c, ['titulo', 'local', 'expansao', 'listas']),
    passos: passosDe(c).map((p, j) => ({ ...identidade(p, j), ...inventario(p, ['titulo', 'onde', 'itens']) })),
  }));
  const listas = itens(ficha.listas).map(l => ({
    ...inventario(l, ['id', 'titulo', 'edicoes', 'colecionaveis']),
    itens: itens(l.itens).map(i => inventario(i, ['id', 'texto'])),
  }));
  const regioes = itens(mapaDe(projeto).regioes).map(r => ({
    ...inventario(r, ['identificador', 'titulo']),
    marcadores: itens(r.marcadores).map(p => ({
      ...inventario(p, ['identificador', 'titulo', 'capitulo', 'passo', 'expansao', 'destinosNoMapa', 'conquistas', 'itens']),
      ...(objeto(p.guia) && { guia: inventario(p.guia, ['capitulo', 'passo', 'listas', 'itens']) }),
      passosRelacionados: itens(p.passosRelacionados).map(v => inventario(v, ['capitulo', 'passo'])),
      ...inventario(objetoOuVazio(p.spoiler), ['revelar_na_etapa']),
    })),
  }));
  return escreverIntercambio({ formato: 'contexto-editorial', versao: 1, jogo: jogo(projeto),
    edicoes, expansoes, conquistas, capitulos, listas, regioes });
}
