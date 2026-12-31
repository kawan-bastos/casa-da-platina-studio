import { ehIdentificador } from '../validacao-do-guia-online.ts';
import { destino, incluirUrl, indexarMidias } from './biblioteca.ts';
import { alterarGeral, aplica, fichaDe, guardarRegistro, ids, indexarIds, itens, nome, objetoOuVazio, texto } from './editores.ts';
import { camposCapitulo, camposEtapa, listaDeIds, problemasDoRegistro, type LoteRoteiro } from './intercambio-roteiro.ts';
import { jsonEquivalente, objeto, type Json, type ObjetoJson } from './json.ts';
import { guardarPonto, idMapa, mapaDe, pontosDe } from './mapas.ts';
import { manterChave } from './preparacao.ts';
import { identificarGuia, serializarProjeto, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';
import { capitulosDe, conferirAncoras, normalizar, passosDe } from './roteiro.ts';
import { mensagemDeErro } from './sessao.ts';

export type AjustesRoteiro = {
  atualizacoes: boolean;
  ignorados: Set<string>;
  preservar: Map<string, Set<string>>;
  destinos: Map<string, string>;
  corrigir: Map<string, ObjetoJson>;
  posicoes: Map<string, number>;
  fontes: boolean;
};

export type Linha = {
  chave: string;
  entrada: ObjetoJson;
  anterior?: ObjetoJson;
  proposta: ObjetoJson;
  erros: string[];
  avisos: string[];
  selecionada: boolean;
  alterada: boolean;
  indice: number;
  destino: number;
  opcoes: ObjetoJson[];
};

export type Capitulo = Linha & { etapas: Linha[] };
export type Vinculo = Linha & { tipo: 'conquista' | 'marcador'; alvo?: Capitulo };

const posicao = (v: Json) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
const chaveOrigem = (item: ObjetoJson) => texto(item.id) || '#' + item.legado;
const rotulo = (v: ObjetoJson) => normalizar(texto(v.titulo).trim());
const unir = (a: Json | undefined, b: Json) => [...new Set([...ids(a), ...ids(b)])];

function prepararLinha(chave: string, entrada: ObjetoJson, ajustes: AjustesRoteiro, opcoes: ObjetoJson[], indice: number): Linha {
  return {
    chave, entrada, opcoes, indice, proposta: {}, erros: [], avisos: [],
    selecionada: !ajustes.ignorados.has(chave), alterada: false, destino: -1,
  };
}

function mesclar(linha: Linha, ajustes: AjustesRoteiro, etapa: boolean) {
  const { anterior, entrada, chave, erros } = linha;
  const campos = { ...entrada, ...ajustes.corrigir.get(chave) };
  const proposta = { ...anterior };
  if (!anterior) proposta.id = entrada.id;
  for (const campo of etapa ? camposEtapa : camposCapitulo) {
    const valor = campos[campo];
    if (valor === undefined || ajustes.preservar.get(chave)?.has(campo)) continue;
    if (campo === 'listas' || campo === 'itens') {
      if (!listaDeIds(valor)) erros.push('Use IDs distintos em ' + campo + '.');
      else proposta[campo] = unir(proposta[campo], valor);
    } else if (campo === 'video' || campo === 'foto') {
      proposta[campo] = objeto(valor) ? { ...objetoOuVazio(proposta[campo]), ...valor } : valor;
    } else proposta[campo] = valor;
  }
  if (!etapa && !anterior) proposta.passos = [];
  linha.proposta = proposta;
  linha.alterada = !anterior || !jsonEquivalente(anterior, proposta);
  if (anterior && !ajustes.atualizacoes) {
    if (linha.alterada) linha.avisos.push('Há diferenças no arquivo. Inclua atualizações para revisá-las.');
    linha.proposta = anterior;
    linha.alterada = false;
    if (etapa) linha.selecionada = false;
  }
}

function registros(entradas: ObjetoJson[], atuais: ObjetoJson[], publicados: ObjetoJson[],
  ajustes: AjustesRoteiro, prefixo: string, pai?: Linha) {
  const porId = indexarIds(atuais);
  const reservados = new Set(publicados.map(v => v.id));
  const titulos = new Set(atuais.map(rotulo));
  const legados = atuais.some(item => item.id === undefined);
  const origens = new Map<string, Linha[]>();
  const destinos = new Map<ObjetoJson, Linha[]>();
  const linhas = entradas.map((entrada, indice) => {
    const chave = prefixo + indice;
    const linha = prepararLinha(chave, entrada, ajustes, atuais, indice);
    const { erros, avisos } = linha;
    const id = texto(entrada.id);
    const escolha = ajustes.destinos.get(chave);
    const legado = entrada.id === undefined && posicao(entrada.legado);
    if (!legado && (!ehIdentificador(id) || entrada.legado !== undefined)) erros.push('Informe um ID válido ou uma posição legada.');
    if (escolha && escolha !== 'novo') linha.anterior = atuais[Number(escolha) - 1];
    else if (legado) linha.anterior = atuais[Number(entrada.legado) - 1];
    else linha.anterior = porId.get(id);
    const anterior = linha.anterior;
    if (legado && (!anterior || anterior.id !== undefined) || escolha && escolha !== 'novo' && !anterior) {
      erros.push('Destino legado ausente ou incompatível. Escolha um registro sem ID.');
    }
    if (id && porId.has(id) && anterior !== porId.get(id)) erros.push('O ID já identifica outro registro.');
    if (escolha === 'novo' && legado) erros.push('Um registro legado requer um destino sem ID.');
    if (!anterior && reservados.has(id)) erros.push('ID publicado ausente do rascunho. Recupere o original.');
    if (!anterior && !escolha && (legados || titulos.has(rotulo(entrada)))) {
      erros.push('Identidade ambígua. Confirme a inclusão ou escolha o registro existente.');
    }
    if (anterior && anterior.id !== entrada.id) avisos.push('O destino mantém sua identidade original.');
    if (anterior && rotulo(entrada) && rotulo(entrada) !== rotulo(anterior)) avisos.push('Título diferente. Confira o objetivo e os vínculos legados.');
    if (pai && !pai.selecionada) linha.selecionada = false;
    mesclar(linha, ajustes, !!pai);
    if (legado && linha.alterada && !escolha) erros.push('Confirme a posição do registro legado antes de atualizar.');
    if (pai && !linha.proposta.id && linha.alterada) avisos.push('Etapa sem ID. Confira os vínculos por título.');
    if (pai && linha.proposta.foto && !entrada.foto) avisos.push('Foto existente preservada.');
    if (!pai && entrada.passos === undefined && !anterior) erros.push('Inclua as etapas do novo capítulo.');
    if (linha.selecionada) {
      const origem = chaveOrigem(entrada);
      origens.set(origem, [...(origens.get(origem) ?? []), linha]);
      if (anterior) destinos.set(anterior, [...(destinos.get(anterior) ?? []), linha]);
    }
    return linha;
  });
  for (const grupo of [...origens.values(), ...destinos.values()]) {
    if (grupo.length > 1) for (const linha of grupo) linha.erros.push('Identidade repetida. Desmarque as duplicatas.');
  }
  const vistos = new Set<string>();
  for (const linha of linhas) {
    const origem = chaveOrigem(linha.entrada);
    if (vistos.has(origem)) linha.avisos.push('Registro duplicado no arquivo.');
    vistos.add(origem);
  }
  return linhas;
}

function inserir(atuais: ObjetoJson[], linhas: Linha[], posicao: number, erros: string[]) {
  const novos: ObjetoJson[] = [];
  const atualizacoes = new Map<ObjetoJson, Linha>();
  const indices = new Map(atuais.map((v, i) => [v, i]));
  let ultima = -1;
  for (const linha of linhas) {
    if (!linha.selecionada) continue;
    if (linha.anterior) {
      const indice = indices.get(linha.anterior)!;
      if (indice < ultima) linha.avisos.push('Ordem diferente no arquivo. A posição atual será mantida.');
      ultima = indice;
      atualizacoes.set(linha.anterior, linha);
    } else {
      linha.destino = posicao + novos.length;
      novos.push(linha.proposta);
    }
  }
  if (posicao < 0 || posicao > atuais.length || !Number.isInteger(posicao)) {
    erros.push('Escolha uma posição válida de inserção.');
    return atuais;
  }
  const resultado = atuais.map((item, i) => {
    const linha = atualizacoes.get(item);
    if (!linha) return item;
    linha.destino = i + (i >= posicao ? novos.length : 0);
    return linha.proposta === item ? item : manterChave(item, linha.proposta);
  });
  return [...resultado.slice(0, posicao), ...novos, ...resultado.slice(posicao)];
}

function conferirEstrutura(atuais: ObjetoJson[], bruto: Json | undefined, etapa: boolean, erros: string[]) {
  if (bruto !== undefined && (!Array.isArray(bruto) || bruto.length !== atuais.length) ||
    atuais.some(v => v.id !== undefined && !ehIdentificador(v.id)) ||
    indexarIds(atuais).size !== atuais.filter(v => v.id !== undefined).length) {
    erros.push('Corrija a estrutura ou os IDs duplicados ' + (etapa ? 'das etapas' : 'dos capítulos') + ' no projeto.');
  }
}

function conferirReferencias(linha: Linha, campo: string, opcoes: Map<string, ObjetoJson>) {
  for (const id of ids(linha.proposta[campo])) {
    const ref = opcoes.get(id);
    if (!ref) linha.erros.push('Referência inexistente ou ambígua · ' + campo + ' · ' + id);
    else linha.avisos.push(id + ' · ' + (nome(ref) || texto(ref.texto)));
  }
}

function prepararCapitulos(projeto: ProjetoDeGuia, lote: LoteRoteiro, ajustes: AjustesRoteiro, erros: string[]) {
  const ficha = fichaDe(projeto.rascunho);
  const atuais = capitulosDe(projeto);
  const publicados = projeto.original ? itens(fichaDe(projeto.original).capitulos) : [];
  const expansoes = indexarIds(itens(ficha.expansoes));
  const listas = indexarIds(itens(ficha.listas));
  const itensChecklist = indexarIds(itens(ficha.listas).flatMap(l => itens(l.itens)));
  const midias = new Set(indexarMidias(projeto).map(m => m.referencia));
  const locais = new Set<string>();
  const preparadas = new Map<string, string>();
  for (const m of projeto.biblioteca ?? []) {
    if ('dados' in m) {
      locais.add(m.referencia);
      const alvo = destino(projeto, m);
      if (alvo?.pronto) preparadas.set(m.referencia, alvo.url);
    }
  }
  conferirEstrutura(atuais, ficha.capitulos, false, erros);
  const capitulos: Capitulo[] = registros(lote.capitulos, atuais, publicados, ajustes, 'c').map(linha => {
    const { anterior, entrada, chave, proposta } = linha;
    const passos = anterior ? passosDe(anterior) : [];
    const original = publicados.find(c => c.id === anterior?.id);
    const etapas = registros(passosDe(entrada), passos, original ? passosDe(original) : [], ajustes, chave + '/', linha);
    linha.erros.push(...problemasDoRegistro(proposta, false));
    conferirEstrutura(passos, anterior?.passos, true, linha.erros);
    conferirReferencias(linha, 'listas', listas);
    if (proposta.expansao && !expansoes.has(texto(proposta.expansao))) linha.erros.push('Expansão inexistente · ' + proposta.expansao);
    for (const etapa of etapas) {
      conferirReferencias(etapa, 'itens', itensChecklist);
      const imagemAtual = texto(objetoOuVazio(etapa.anterior?.foto).imagem);
      const recebida = texto(objetoOuVazio(etapa.proposta.foto).imagem);
      if (recebida && recebida === preparadas.get(imagemAtual)) {
        etapa.proposta.foto = { ...objetoOuVazio(etapa.proposta.foto), imagem: imagemAtual };
        etapa.alterada = !jsonEquivalente(etapa.anterior!, etapa.proposta);
        etapa.avisos.push('A URL corresponde à foto local preparada. A biblioteca preserva o arquivo.');
      }
      const foto = texto(objetoOuVazio(etapa.proposta.foto).imagem);
      const preservada = foto === objetoOuVazio(etapa.anterior?.foto).imagem;
      etapa.erros.push(...problemasDoRegistro(etapa.proposta, true, preservada ? locais : undefined));
      if (foto && !preservada) {
        if (midias.has(foto)) etapa.avisos.push('URL repetida. A biblioteca reutiliza a imagem.');
        if (etapa.selecionada) midias.add(foto);
      }
      if (!etapa.proposta.foto && !etapa.proposta.video) etapa.avisos.push('Sem mídia associada.');
    }
    const final = inserir(passos, etapas, ajustes.posicoes.get(chave) ?? passos.length, linha.erros);
    if (!final.length) linha.erros.push('Selecione pelo menos uma etapa para o capítulo.');
    if (etapas.some(e => e.selecionada && e.alterada)) linha.proposta = { ...proposta, passos: final };
    if (anterior && anterior.expansao !== proposta.expansao && itens(ficha.conquistas).some(m =>
      m.capitulo === anterior.id && m.expansao !== proposta.expansao)) {
      linha.erros.push('A expansão proposta conflita com conquistas já vinculadas. Preserve a expansão atual.');
    }
    return { ...linha, etapas };
  });
  const resultado = inserir(atuais, capitulos, ajustes.posicoes.get('capitulos') ?? atuais.length, erros);
  return { capitulos, resultado };
}

function conferirConquista(linha: Vinculo, ficha: ObjetoJson, capitulo: ObjetoJson, passos: string[]) {
  const meta = linha.anterior!;
  const { erros, avisos } = linha;
  const edicoes = itens(ficha.edicoes);
  const aplicaveis = edicoes.filter(e => aplica(meta, e));
  if (!aplicaveis.length || meta.edicoes !== undefined && !listaDeIds(meta.edicoes) ||
    ids(meta.edicoes).some(id => !edicoes.some(e => e.id === id))) erros.push('Confira as edições da conquista.');
  avisos.push('Edições · ' + aplicaveis.map(nome).join(', '));
  if (meta.capitulo !== undefined && meta.capitulo !== capitulo.id) erros.push('A conquista já pertence a outro capítulo · ' + meta.capitulo);
  if (meta.expansao !== capitulo.expansao) erros.push('Expansão da conquista incompatível com o capítulo.');
  if (meta.passos !== undefined && !listaDeIds(meta.passos)) erros.push('Corrija os passos da conquista no projeto.');
  const propostos = unir(meta.passos, passos);
  const etapas = new Set(passosDe(capitulo).map(p => p.id));
  if (propostos.some(id => !etapas.has(id))) erros.push('A conquista aponta para etapas inexistentes.');
  const listas = indexarIds(itens(ficha.listas));
  for (const id of ids(meta.listas)) {
    const lista = listas.get(id);
    if (!lista || aplicaveis.some(e => !aplica(lista, e))) erros.push('Lista incompatível com as edições · ' + id);
  }
  const campos = { capitulo: capitulo.id, ...(propostos.length && { passos: propostos }) };
  linha.proposta = { ...meta, ...campos };
  if (ids(meta.passos).length && propostos.length > ids(meta.passos).length) {
    avisos.push('A primeira etapa continua como destino. O cartão passa para a última etapa vinculada.');
  }
}

function conferirMarcador(linha: Vinculo, capitulo: ObjetoJson, passo?: string) {
  const ponto = linha.anterior!;
  const { erros } = linha;
  const adicionais = itens(ponto.passosRelacionados);
  if (ponto.passosRelacionados !== undefined && (!Array.isArray(ponto.passosRelacionados) ||
    ponto.passosRelacionados.length !== adicionais.length || !ponto.capitulo)) {
    erros.push('Corrija as etapas relacionadas no mapa.');
    return;
  }
  const vinculo = { capitulo: capitulo.id, ...(passo && { passo }) };
  linha.proposta = ponto;
  if (ponto.capitulo === undefined && ponto.passo === undefined ||
    ponto.capitulo === capitulo.id && ponto.passo === undefined) {
    linha.proposta = { ...ponto, ...vinculo };
  } else if (ponto.capitulo !== capitulo.id || passo && ponto.passo !== passo) {
    if (!passo) erros.push('O marcador já tem outro capítulo principal.');
    else if (!adicionais.some(v => v.capitulo === capitulo.id && v.passo === passo)) {
      linha.proposta = { ...ponto, passosRelacionados: [...adicionais, vinculo] };
    }
  }
}

function revisarVinculos(projeto: ProjetoDeGuia, lote: LoteRoteiro, capitulos: Capitulo[], ajustes: AjustesRoteiro) {
  const ficha = fichaDe(projeto.rascunho);
  const metas = indexarIds(itens(ficha.conquistas));
  const mapa = mapaDe(projeto);
  const regioes = indexarIds(itens(mapa.regioes), idMapa);
  const pontos = indexarIds(pontosDe(mapa), idMapa);
  const porCapitulo = new Map(capitulos.filter(c => c.selecionada).map(c => [texto(c.entrada.id), c]));
  const etapasPorCapitulo = new Map(capitulos.map(c => [c, new Map(c.etapas.filter(e => e.selecionada)
    .map(e => [texto(e.entrada.id), e]))]));
  const usados = new Set<string>();
  const marcadores = new Map<string, ObjetoJson>();
  const vinculos: Vinculo[] = [];
  function revisar(entrada: ObjetoJson, tipo: Vinculo['tipo'], indice: number) {
    const chave = tipo + indice;
    const dados = { ...entrada, ...ajustes.corrigir.get(chave) };
    const conquista = tipo === 'conquista';
    const id = texto(conquista ? dados.id : dados.identificador);
    const alvo = porCapitulo.get(texto(dados.capitulo));
    const linha: Vinculo = { ...prepararLinha(chave, entrada, ajustes, [], indice), tipo, alvo };
    vinculos.push(linha);
    const { erros, avisos } = linha;
    const original = (conquista ? metas : pontos).get(id);
    linha.anterior = conquista ? original : marcadores.get(id) ?? original;
    linha.proposta = linha.anterior ?? dados;
    if (!ajustes.atualizacoes) linha.selecionada = false;
    if (!linha.anterior) erros.push('Referência inexistente ou ambígua · ' + id + '. Corrija ou deixe como pendência.');
    if (!ehIdentificador(dados.capitulo) || !alvo || !ehIdentificador(alvo.proposta.id)) {
      erros.push('Selecione um capítulo identificado do arquivo · ' + dados.capitulo);
    }
    if (!conquista && (!regioes.has(texto(dados.regiao)) ||
      !itens(regioes.get(texto(dados.regiao))?.marcadores).includes(original!))) {
      erros.push('Região incompatível · ' + dados.regiao);
    }
    const passos = conquista ? dados.passos : dados.passo === undefined ? undefined : [dados.passo];
    if (passos !== undefined && !listaDeIds(passos)) erros.push('Confira os IDs das etapas vinculadas.');
    const destinos = ids(passos).map(id => {
      const etapa = alvo && etapasPorCapitulo.get(alvo)?.get(id);
      if (!etapa || !ehIdentificador(etapa.proposta.id)) erros.push('Etapa ausente ou desmarcada · ' + id);
      return texto(etapa?.proposta.id);
    });
    if (linha.anterior) avisos.push(nome(linha.anterior));
    if (erros.length || !alvo || !linha.anterior) return;
    if (conquista) conferirConquista(linha, ficha, alvo.proposta, destinos);
    else conferirMarcador(linha, alvo.proposta, destinos[0]);
    linha.alterada = !jsonEquivalente(linha.proposta, linha.anterior);
    if (!linha.selecionada) return;
    const identificador = tipo + '/' + id + (conquista ? '' : '/' + dados.capitulo + '/' + (dados.passo ?? ''));
    if (usados.has(identificador)) erros.push('Vínculo repetido. Desmarque a duplicata.');
    usados.add(identificador);
    if (!conquista && !erros.length) marcadores.set(id, linha.proposta);
  }
  lote.conquistas.forEach((v, i) => revisar(v, 'conquista', i));
  lote.marcadores.forEach((v, i) => revisar(v, 'marcador', i));
  return vinculos;
}

export function revisarRoteiro(projeto: ProjetoDeGuia, lote: LoteRoteiro, ajustes: AjustesRoteiro) {
  const ficha = fichaDe(projeto.rascunho);
  const erros: string[] = [];
  const avisos: string[] = [];
  if (identificarGuia(projeto) !== lote.jogo.id) erros.push('O ID do jogo diverge do projeto.');
  if (lote.jogo.titulo && projeto.rascunho.catalogo?.titulo !== lote.jogo.titulo) avisos.push('Título diferente no projeto.');
  const { capitulos, resultado } = prepararCapitulos(projeto, lote, ajustes, erros);
  const vinculos = revisarVinculos(projeto, lote, capitulos, ajustes);
  const linhas = [...capitulos.flatMap(c => [c, ...c.etapas]), ...vinculos];
  const enderecos = new Set(itens(ficha.fontes).map(f => enderecoDeFonte(f.endereco)));
  const fontes = lote.fontes.filter(f => {
    const url = enderecoDeFonte(f.endereco);
    if (enderecos.has(url)) {
      avisos.push('Fonte já cadastrada ou repetida · ' + f.endereco);
      return false;
    }
    enderecos.add(url);
    return true;
  });
  const escolhidas = linhas.filter(l => l.selecionada);
  const alteracoes = escolhidas.filter(l => l.alterada).length + (ajustes.fontes ? fontes.length : 0);
  const conflitos = escolhidas.filter(l => l.erros.length).length;
  let novo = projeto;
  if (!erros.length && !conflitos && alteracoes) {
    try {
      if (capitulos.some(c => c.selecionada && (c.alterada || c.etapas.some(e => e.selecionada && e.alterada)))) {
        novo = conferirAncoras(alterarGeral(projeto, 'ficha', { capitulos: resultado }));
      }
      for (const c of capitulos) {
        for (const etapa of c.etapas) {
          const foto = texto(objetoOuVazio(etapa.proposta.foto).imagem);
          if (etapa.selecionada && foto && foto !== objetoOuVazio(etapa.anterior?.foto).imagem) novo = incluirUrl(novo, foto);
        }
      }
      for (const v of vinculos) {
        if (!v.selecionada || !v.alterada) continue;
        if (v.tipo === 'conquista') {
          novo = guardarRegistro(novo, 'conquistas', v.anterior, { capitulo: v.proposta.capitulo, passos: v.proposta.passos });
        } else {
          const regiao = itens(mapaDe(novo).regioes).find(r => itens(r.marcadores).some(p => p.identificador === v.proposta.identificador))!;
          const ponto = itens(regiao.marcadores).find(p => p.identificador === v.proposta.identificador)!;
          novo = guardarPonto(novo, regiao, ponto, v.proposta);
        }
      }
      if (ajustes.fontes && fontes.length) {
        if (ficha.fontes !== undefined && !Array.isArray(ficha.fontes)) throw new Error('Corrija a lista de fontes do projeto.');
        novo = alterarGeral(novo, 'ficha', { fontes: [...(ficha.fontes ?? []), ...fontes.map(f => ({ ...f, grupo: 'roteiro' }))] });
      }
    } catch (erro) { erros.push(mensagemDeErro(erro)); }
  }
  return { capitulos, linhas, vinculos, fontes, avisos, erros, conflitos, alteracoes, novo };
}

export function aplicarRoteiro(projeto: ProjetoDeGuia, lote: LoteRoteiro, ajustes: AjustesRoteiro) {
  const revisao = revisarRoteiro(projeto, lote, ajustes);
  if (revisao.erros.length || revisao.conflitos || !revisao.alteracoes) throw new Error('Revise os conflitos e a seleção.');
  if (new TextEncoder().encode(serializarProjeto(revisao.novo)).length > 128 * 1024 * 1024) {
    throw new Error('O lote ultrapassaria o limite de 128 MiB do projeto.');
  }
  return revisao.novo;
}
