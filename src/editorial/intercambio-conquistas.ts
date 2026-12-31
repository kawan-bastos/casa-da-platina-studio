import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehChaveDaConquistaSteam, ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { aplica, chaves, fichaDe, graus, itens, objetoOuVazio, plataformas, texto } from './editores.ts';
import { escreverJson, lerJson, objeto, type Json, type ObjetoJson } from './json.ts';
import { identificarGuia, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';

export type Lote = {
  jogo: ObjetoJson;
  edicoes: ObjetoJson[];
  fontes: ObjetoJson[];
  linhas: { dados: ObjetoJson; erros: string[] }[];
};

const campos = ['id', 'titulo', 'descricao', 'grau', 'gamerscore', 'oculta', 'icone', 'expansao', 'edicoes', 'steam'];
const colunas = ['formato', 'versao', 'jogo', 'tituloJogo', 'edicoesProjeto', 'fontes', ...campos];
const inteiro = (v: Json) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;

function exigir(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(mensagem);
}

function conferir(valor: Json, permitidos: string[], contexto: string) {
  exigir(objeto(valor), contexto + ' deve ser um objeto.');
  for (const campo of Object.keys(valor)) {
    exigir(permitidos.includes(campo), contexto + ' · Campo desconhecido “' + campo + '”.');
  }
  return valor;
}

function lista(valor: Json, contexto: string) {
  exigir(Array.isArray(valor), contexto + ' deve ser uma lista.');
  return valor;
}

// JSON.parse conserva apenas a última propriedade. Confira as chaves do texto já validado.
function lerSemRepeticoes(conteudo: string) {
  const valor = lerJson(conteudo);
  const pilha: Set<string>[] = [];
  for (const token of conteudo.matchAll(/"(?:[^"\\]|\\.)*"|[{}]/g)) {
    if (token[0] === '{') pilha.push(new Set());
    else if (token[0] === '}') pilha.pop();
    else if (/^\s*:/.test(conteudo.slice(token.index + token[0].length))) {
      const chave = JSON.parse(token[0]) as string;
      const vistas = pilha.at(-1)!;
      exigir(!vistas.has(chave), 'Propriedade JSON repetida · ' + chave);
      vistas.add(chave);
    }
  }
  return valor;
}

function conferirLinha(valor: Json, edicoes: Set<Json>) {
  const dados = objetoOuVazio(valor);
  const erros: string[] = [];
  if (!objeto(valor)) erros.push('Informe um objeto de conquista.');
  for (const campo of Object.keys(dados)) {
    if (!campos.includes(campo)) erros.push('Campo desconhecido · ' + campo);
  }
  if (!ehTexto(dados.titulo)) erros.push('Informe o título oficial.');
  if (dados.id !== undefined && !ehIdentificador(dados.id)) erros.push('ID inválido. Use até 100 caracteres minúsculos, números e hífens entre segmentos.');
  if (dados.descricao !== undefined && !ehTexto(dados.descricao)) erros.push('Preencha a descrição ou omita o campo.');
  if (dados.oculta !== undefined && typeof dados.oculta !== 'boolean') erros.push('Use true ou false em oculta.');
  if (dados.grau !== undefined && !graus.includes(texto(dados.grau))) erros.push('Grau inválido. Use Bronze, Prata, Ouro ou Platina.');
  if (dados.gamerscore !== undefined && !inteiro(dados.gamerscore)) erros.push('Informe um Gamerscore inteiro positivo.');
  if (dados.icone !== undefined && !ehMidiaDeGuiaOficial(dados.icone)) erros.push('Ícone inválido. Use uma URL HTTPS de imagem aceita pela biblioteca.');
  if (dados.expansao !== undefined && dados.expansao !== null && !ehIdentificador(dados.expansao)) erros.push('Use o ID da expansão ou null para o jogo base.');
  if (dados.edicoes !== undefined) {
    const ids = dados.edicoes;
    if (!Array.isArray(ids) || !ids.length || !ids.every(ehIdentificador) || new Set(ids).size !== ids.length) {
      erros.push('Informe uma lista de IDs de edições distintos.');
    } else {
      for (const id of ids) if (!edicoes.has(id)) erros.push('Declare a edição ' + id + ' no cabeçalho.');
    }
  }
  if (dados.steam !== undefined && !objeto(dados.steam)) erros.push('Use um objeto com as chaves Steam por edição.');
  for (const [id, chave] of Object.entries(objetoOuVazio(dados.steam))) {
    if (!edicoes.has(id)) erros.push('Declare a edição Steam ' + id + ' no cabeçalho.');
    if (!ehChaveDaConquistaSteam(chave)) erros.push('Chave Steam inválida em ' + id + '. Use até 128 letras, números, hífens ou sublinhados.');
  }
  return { dados, erros };
}

export function lerLote(conteudo: string, csv = false): Lote {
  exigir(new TextEncoder().encode(conteudo).length <= 16 * 1024 * 1024, 'Use um arquivo de até 16 MiB.');
  const raiz = conferir(csv ? lerCsv(conteudo) : lerSemRepeticoes(conteudo),
    ['formato', 'versao', 'jogo', 'edicoes', 'fontes', 'conquistas'], 'Arquivo');
  exigir(raiz.formato === 'conquistas' && raiz.versao === 1, 'Use o formato conquistas, versão 1.');
  const jogo = conferir(raiz.jogo, ['id', 'titulo'], 'Jogo');
  exigir(ehIdentificador(jogo.id) && (jogo.titulo === undefined || ehTexto(jogo.titulo)), 'Informe o ID do jogo e, se disponível, seu título.');
  const ids = new Set<Json>();
  const edicoes = lista(raiz.edicoes === undefined ? [] : raiz.edicoes, 'Edições').map((valor, i) => {
    const e = conferir(valor, ['id', 'plataforma', 'appId'], 'Edição ' + (i + 1));
    exigir(ehIdentificador(e.id) && !ids.has(e.id), 'ID de edição inválido ou repetido · ' + texto(e.id));
    exigir(Object.hasOwn(plataformas, texto(e.plataforma)), 'Use steam, xbox ou playstation em ' + e.id + '.');
    exigir(e.appId === undefined || e.plataforma === 'steam' && inteiro(e.appId) && Number(e.appId) <= 4294967295,
      'AppID inválido em ' + e.id + '. Use um inteiro de 1 a 4.294.967.295 somente para Steam.');
    ids.add(e.id);
    return e;
  });
  const fontes = lista(raiz.fontes === undefined ? [] : raiz.fontes, 'Fontes').map((valor, i) => {
    const f = conferir(valor, ['titulo', 'endereco', 'provedor'], 'Fonte ' + (i + 1));
    exigir(ehTexto(f.titulo) && enderecoDeFonte(f.endereco) && (f.provedor === undefined || ehTexto(f.provedor)),
      'Fonte ' + (i + 1) + ' · Informe título, endereço HTTPS válido e, opcionalmente, provedor.');
    return f;
  });
  const linhas = lista(raiz.conquistas, 'Conquistas').map(v => conferirLinha(v, ids));
  exigir(linhas.length, 'Inclua pelo menos uma conquista.');
  return { jogo, edicoes, fontes, linhas };
}

function lerCsv(conteudo: string): ObjetoJson {
  const entrada = conteudo.replace(/^\uFEFF/, '');
  const separador = entrada.split(/\r|\n/, 1)[0].includes(';') ? ';' : ',';
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = '';
  let estado: 'livre' | 'aspas' | 'fechado' = 'livre';
  for (let i = 0; i <= entrada.length; i++) {
    const c = entrada[i];
    if (estado === 'aspas') {
      exigir(c !== undefined, 'CSV · Aspas abertas no registro ' + linhas.length + '.');
      if (c === '"' && entrada[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') estado = 'fechado';
      else campo += c;
    } else if (c === separador || c === '\r' || c === '\n' || c === undefined) {
      linha.push(campo);
      campo = '';
      estado = 'livre';
      if (c !== separador) {
        if (c === '\r' && entrada[i + 1] === '\n') i++;
        if (linha.length > 1 || linha[0]) linhas.push(linha);
        linha = [];
      }
    } else {
      exigir(estado !== 'fechado' && (c !== '"' || !campo), 'CSV · Confira as aspas no registro ' + linhas.length + '.');
      if (c === '"') estado = 'aspas';
      else campo += c;
    }
  }
  const cabecalho = linhas.shift() ?? [];
  exigir(new Set(cabecalho).size === cabecalho.length && cabecalho.every(c => colunas.includes(c)),
    'CSV · Colunas repetidas ou desconhecidas. Use ' + colunas.join(', ') + '.');
  const raiz: ObjetoJson = {};
  raiz.conquistas = linhas.map((valores, i) => {
    exigir(valores.length === cabecalho.length, 'CSV · Confira o número de colunas no registro ' + (i + 1) + '.');
    const dados: ObjetoJson = {};
    for (const [j, coluna] of cabecalho.entries()) {
      const valor = valores[j].replace(/^'(?='*[\s]*[=+\-@])/, '');
      if (!valor) continue;
      if (!campos.includes(coluna)) {
        exigir(!i, 'CSV · Informe ' + coluna + ' somente no primeiro registro.');
        if (coluna === 'jogo') raiz.jogo = { ...objetoOuVazio(raiz.jogo), id: valor };
        else if (coluna === 'tituloJogo') raiz.jogo = { ...objetoOuVazio(raiz.jogo), titulo: valor };
        else if (coluna === 'edicoesProjeto') raiz.edicoes = lerSemRepeticoes(valor);
        else if (coluna === 'fontes') raiz.fontes = lerSemRepeticoes(valor);
        else raiz[coluna] = coluna === 'versao' && valor === '1' ? 1 : valor;
      } else if (coluna === 'steam') dados.steam = lerSemRepeticoes(valor);
      else if (coluna === 'edicoes') dados.edicoes = valor.split('|');
      else if (coluna === 'expansao' && valor === 'null') dados.expansao = null;
      else if (coluna === 'gamerscore' && /^\d+$/.test(valor)) dados.gamerscore = Number(valor);
      else if (coluna === 'oculta' && ['true', 'false'].includes(valor)) dados.oculta = valor === 'true';
      else dados[coluna] = valor;
    }
    return dados;
  });
  return raiz;
}

function celula(valor: Json | undefined) {
  if (valor === undefined) return '';
  let campo = typeof valor === 'string' ? valor : JSON.stringify(valor);
  if (/^'*[\s]*[=+\-@]/.test(campo)) campo = "'" + campo;
  return '"' + campo.replaceAll('"', '""') + '"';
}

export function exportarLote(projeto: ProjetoDeGuia, metas: ObjetoJson[], csv: boolean) {
  const id = identificarGuia(projeto);
  exigir(id && metas.length, 'Confira o ID do jogo e selecione pelo menos uma conquista.');
  const ficha = fichaDe(projeto.rascunho);
  const titulo = projeto.rascunho.catalogo?.titulo;
  const jogo = { id, ...(ehTexto(titulo) && { titulo }) };
  const edicoes = itens(ficha.edicoes).map(e => {
    const appId = objetoOuVazio(e.steam).appId;
    return { id: e.id, plataforma: e.plataforma, ...(appId !== undefined && { appId }) };
  });
  const fontes = itens(ficha.fontes).filter(f => f.grupo === 'conquistas').map(f =>
    ({ titulo: f.titulo, endereco: f.endereco, ...(f.provedor !== undefined && { provedor: f.provedor }) }));
  const usadas = new Set<string>();
  const conquistas = metas.map(meta => {
    exigir(ehIdentificador(meta.id), 'Resolução de ID necessária antes de exportar · ' + texto(meta.titulo));
    const dados: ObjetoJson = { expansao: null };
    for (const campo of campos) {
      if (campo !== 'steam' && Object.hasOwn(meta, campo)) dados[campo] = meta[campo];
    }
    const steam: ObjetoJson = {};
    for (const e of itens(ficha.edicoes)) {
      const chave = chaves(e)[texto(meta.id)];
      if (chave !== undefined) {
        exigir(e.plataforma === 'steam' && aplica(meta, e), 'Resolva a chave fora da edição de ' + texto(meta.id) + '.');
        const referencia = e.id + ':' + chave;
        exigir(!usadas.has(referencia), 'Resolva a chave Steam repetida em ' + e.id + ' · ' + chave);
        usadas.add(referencia);
        steam[texto(e.id)] = chave;
      }
    }
    if (Object.keys(steam).length) dados.steam = steam;
    return dados;
  });
  const arquivo = { formato: 'conquistas', versao: 1, jogo, edicoes, fontes, conquistas };
  const json = escreverJson(arquivo, 2);
  const lote = lerLote(json);
  for (const { dados, erros } of lote.linhas) {
    exigir(!erros.length && ehIdentificador(dados.id), texto(dados.id) + ' · ' + (erros.join(' ') || 'Informe um ID válido.'));
  }
  exigir(new Set(conquistas.map(c => c.id)).size === conquistas.length, 'Resolva os IDs duplicados antes de exportar.');
  if (!csv) return json;
  const linhas = conquistas.map((c, i) => {
    const valores: ObjetoJson = { ...c, ...(!i && { formato: arquivo.formato, versao: 1, jogo: id,
      tituloJogo: jogo.titulo ?? '', edicoesProjeto: edicoes, fontes }) };
    if (Array.isArray(c.edicoes)) valores.edicoes = c.edicoes.join('|');
    return colunas.map(coluna => celula(valores[coluna])).join(',');
  });
  return '\uFEFF' + [colunas.join(','), ...linhas].join('\r\n') + '\r\n';
}
