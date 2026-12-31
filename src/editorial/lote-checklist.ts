import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { indexarChecklist, prepararLista, salvarChecklist, type IndiceChecklist } from './checklist.ts';
import { alterarGeral, aplica, edicoesAusentes, fichaDe, guardarRegistro, ids, indexarIds, itens, nome, texto } from './editores.ts';
import { camposLista, destinos, type LoteChecklist, type Vinculo } from './intercambio-checklist.ts';
import { jsonEquivalente, objeto, type ObjetoJson } from './json.ts';
import { guardarPonto, idMapa, mapaDe } from './mapas.ts';
import { manterChave } from './preparacao.ts';
import { identificarGuia, serializarProjeto, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';
import { alterarCapitulo, alterarPasso, normalizar } from './roteiro.ts';
import { mensagemDeErro } from './sessao.ts';

export type AjustesChecklist = {
  atualizacoes: boolean;
  fontes: boolean;
  ignorados: Set<string>;
  confirmados: Set<string>;
  posicoes: Map<string, number>;
  edicoes: Map<string, string[] | 'todas'>;
  destinos: Map<string, ObjetoJson>;
};

export type Linha = {
  chave: string;
  entrada: ObjetoJson;
  anterior?: ObjetoJson;
  proposta: ObjetoJson;
  diferencas: string[];
  selecionada: boolean;
  alterada: boolean;
  erros: string[];
  semelhantes: string[];
  posicao?: number;
  foraDeOrdem: boolean;
};

export type Lista = Linha & { itens: Linha[] };
export type Associacao = Vinculo & {
  chave: string;
  campo: string;
  anterior?: ObjetoJson;
  pai?: ObjetoJson;
  novos: string[];
  erros: string[];
  selecionada: boolean;
};

function agrupar(registros: ObjetoJson[], campo: string) {
  const grupos = new Map<string, ObjetoJson[]>();
  for (const r of registros) {
    const valor = normalizar(texto(r[campo]).trim());
    const grupo = grupos.get(valor) ?? [];
    grupo.push(r);
    grupos.set(valor, grupo);
  }
  return grupos;
}

function estruturar(registros: ObjetoJson[], anteriores: ObjetoJson[], campo: 'titulo' | 'texto', prefixo: string,
  ajustes: AjustesChecklist, ativo: boolean) {
  const atuais = indexarIds(anteriores);
  const posicoes = new Map(anteriores.map((v, i) => [v, i + 1]));
  const porTexto = agrupar([...anteriores, ...registros], campo);
  const repetidos = new Set<string>();
  const vistos = new Set<string>();
  let ultima = 0;
  const linhas = registros.map((entrada, i): Linha => {
    const chave = prefixo + i;
    const id = texto(entrada.id);
    const anterior = atuais.get(id);
    const posicao = anterior && posicoes.get(anterior);
    const foraDeOrdem = !!posicao && posicao < ultima;
    if (posicao) ultima = Math.max(posicao, ultima);
    const selecionada = ativo && !ajustes.ignorados.has(chave);
    if (selecionada && vistos.has(id)) repetidos.add(id);
    if (selecionada) vistos.add(id);
    const proposta = { ...anterior, ...entrada };
    const semelhantes = (porTexto.get(normalizar(texto(entrada[campo]).trim())) ?? [])
      .slice(0, 6).filter(v => v.id !== id).map(v => texto(v.id));
    const erros: string[] = [];
    const alterada = !anterior || !jsonEquivalente(anterior[campo], proposta[campo]);
    if (campo === 'texto' && anterior && alterada && !ajustes.confirmados.has(chave)) {
      erros.push('Confirme que o texto descreve o mesmo objetivo.');
    } else if (semelhantes.length && alterada && (!anterior || ajustes.atualizacoes) && !ajustes.confirmados.has(chave)) {
      erros.push('Texto semelhante. Confira a identidade ou ignore o registro.');
    }
    return { chave, entrada, anterior, proposta, selecionada, alterada, erros, semelhantes,
      diferencas: alterada ? [campo] : [], posicao, foraDeOrdem };
  });
  for (const linha of linhas) {
    if (repetidos.has(texto(linha.entrada.id))) linha.erros.push('ID repetido na seleção. Mantenha apenas uma ocorrência.');
  }
  return linhas;
}

function mesclar(anteriores: ObjetoJson[], linhas: Linha[], posicao?: number) {
  const alterados = new Map<ObjetoJson, ObjetoJson>();
  const novos: ObjetoJson[] = [];
  for (const linha of linhas) {
    if (!linha.selecionada || !linha.alterada) continue;
    if (linha.anterior) alterados.set(linha.anterior, manterChave(linha.anterior, linha.proposta));
    else novos.push(linha.proposta);
  }
  const ordem = anteriores.map(v => alterados.get(v) ?? v);
  const inicio = posicao ?? ordem.length;
  if (!Number.isInteger(inicio) || inicio < 0 || inicio > ordem.length) throw new Error('Confira a posição de inserção.');
  return [...ordem.slice(0, inicio), ...novos, ...ordem.slice(inicio)];
}

function revisarListas(p: ProjetoDeGuia, indice: IndiceChecklist, lote: LoteChecklist, ajustes: AjustesChecklist) {
  const linhas = estruturar(lote.listas, indice.listas, 'titulo', 'l', ajustes, true);
  const donos = new Map(indice.listas.flatMap(l => itens(l.itens).map(v => [v.id, l] as const)));
  const origens = new Map([...indice.publicadas.values()].flatMap(l => itens(l.itens).map(v => [v.id, l.id] as const)));
  const porId = new Map<string, Linha[]>();
  const edicoes = indexarIds(indice.edicoes);
  const listas = linhas.map((linha): Lista => {
    const { anterior, entrada, chave, selecionada, erros } = linha;
    const filhos = estruturar(itens(entrada.itens), itens(anterior?.itens), 'texto', chave + ':', ajustes, selecionada);
    for (const filho of filhos) {
      const id = texto(filho.entrada.id);
      const grupo = porId.get(id) ?? [];
      grupo.push(filho);
      porId.set(id, grupo);
      if (origens.has(id) && origens.get(id) !== entrada.id) {
        filho.erros.push('ID publicado na lista ' + origens.get(id) + '. Preserve a origem.');
      } else if (donos.has(id) && donos.get(id) !== anterior) {
        filho.erros.push('ID já usado em ' + nome(donos.get(id)!) + '. Confira a lista de origem.');
      } else if (!filho.anterior && indice.idsItens.has(id)) {
        filho.erros.push('ID reservado por uma referência ou pelo original.');
      }
      if (filho.anterior && !ajustes.atualizacoes) filho.selecionada = false;
    }
    if (!anterior && indice.idsListas.has(entrada.id)) erros.push('ID reservado por uma referência ou pelo original.');
    const cobertura = ajustes.edicoes.get(chave) ?? entrada.edicoes;
    const campos = {
      ...(ehTexto(entrada.titulo) && { titulo: entrada.titulo }),
      ...(typeof entrada.colecionaveis === 'boolean' && { colecionaveis: entrada.colecionaveis }),
      ...(cobertura !== undefined && { edicoes: cobertura === 'todas' ? undefined : ids(cobertura) }),
    };
    const base: ObjetoJson = anterior ?? { id: entrada.id };
    if (!anterior && !ehTexto(entrada.titulo)) erros.push('Informe o título da nova lista no JSON.');
    if (!anterior && cobertura === undefined) erros.push('Escolha a cobertura da nova lista.');
    if (!anterior && !filhos.some(v => v.selecionada)) erros.push('Selecione pelo menos um item para criar a lista.');
    const proposta: ObjetoJson = { ...base, ...campos };
    if (cobertura === 'todas') delete proposta.edicoes;
    linha.diferencas = camposLista.filter(c => !anterior || !jsonEquivalente(base[c], proposta[c]));
    linha.alterada = linha.diferencas.length > 0;
    if (anterior && !ajustes.atualizacoes) {
      linha.proposta = anterior;
      linha.alterada = false;
    } else {
      linha.proposta = proposta;
      if (linha.alterada) {
        try {
          linha.proposta = prepararLista(p, indice, base, campos);
          if (anterior && indice.referencias(anterior).some(r => r.tipo !== 'Conquista') &&
            indice.edicoes.some(e => aplica(anterior, e) && !aplica(proposta, e))) {
            erros.push('A redução de cobertura afeta roteiro ou mapa. Revise no editor individual.');
          }
        } catch (erro) { erros.push(mensagemDeErro(erro)); }
      }
    }
    const aplicaveis = linha.proposta.edicoes;
    if (aplicaveis !== undefined && (!Array.isArray(aplicaveis) || !aplicaveis.length ||
      new Set(aplicaveis).size !== aplicaveis.length || aplicaveis.some(id => !edicoes.has(texto(id))))) {
      erros.push('Edições ausentes ou incompatíveis. Corrija a cobertura.');
    }
    const itensAlterados = filhos.some(v => v.selecionada && v.alterada);
    if (itensAlterados) {
      linha.proposta = { ...linha.proposta, itens: mesclar(itens(anterior?.itens), filhos, ajustes.posicoes.get(chave)) };
    }
    return { ...linha, itens: filhos };
  });
  for (const grupo of porId.values()) {
    if (grupo.filter(v => v.selecionada).length > 1) {
      for (const v of grupo) v.erros.push('ID de item repetido no lote. Selecione uma única ocorrência.');
    }
  }
  return listas;
}

function revisarVinculos(p: ProjetoDeGuia, lote: LoteChecklist, listas: Lista[], ajustes: AjustesChecklist) {
  const ficha = fichaDe(p.rascunho);
  const metas = indexarIds(itens(ficha.conquistas));
  const capitulos = indexarIds(itens(ficha.capitulos));
  const regioes = indexarIds(itens(mapaDe(p).regioes), idMapa);
  const pontos = indexarIds(itens(mapaDe(p).regioes).flatMap(r => itens(r.marcadores)), idMapa);
  const passos = new Map([...capitulos.values()].map(c => [c, indexarIds(itens(c.passos))]));
  const edicoes = itens(ficha.edicoes);
  const objetivos = new Map<string, Lista>();
  const grupos = new Map<string, Lista>();
  const idsItens = new Set<string>();
  const idsListas = new Set<string>();
  for (const l of listas) {
    idsListas.add(texto(l.entrada.id));
    if (l.selecionada) grupos.set(texto(l.entrada.id), l);
    for (const v of l.itens) {
      idsItens.add(texto(v.entrada.id));
      if (v.selecionada) objetivos.set(texto(v.entrada.id), l);
    }
  }
  const repetidos = new Map<string, Associacao>();
  return lote.vinculos.map(({ tipo, dados: entrada }, i): Associacao => {
    const chave = 'v' + i;
    const dados = { ...entrada, ...ajustes.destinos.get(chave) };
    const campo = destinos[tipo].at(-1)!;
    const erros: string[] = [];
    const id = texto(dados.id ?? dados.identificador);
    const pai = tipo === 'passos' ? capitulos.get(texto(dados.capitulo)) :
      tipo === 'marcadores' ? regioes.get(texto(dados.regiao)) : undefined;
    const anterior = tipo === 'conquistas' ? metas.get(id) : tipo === 'capitulos' ? capitulos.get(id) :
      tipo === 'passos' ? pai && passos.get(pai)?.get(id) : pontos.get(id);
    if (!anterior || tipo === 'marcadores' && !itens(pai?.marcadores).includes(anterior)) {
      erros.push('Destino ausente ou ambíguo. Corrija os IDs ou deixe o vínculo pendente.');
    }
    const atuais = ids(anterior?.[campo]);
    if (anterior?.[campo] !== undefined && (!Array.isArray(anterior[campo]) || atuais.length !== anterior[campo].length ||
      new Set(atuais).size !== atuais.length || !atuais.every(ehIdentificador))) {
      erros.push('Corrija as referências existentes no destino.');
    }
    const novos: string[] = [];
    let relevante = false;
    const selecionados = campo === 'itens' ? objetivos : grupos;
    const presentes = campo === 'itens' ? idsItens : idsListas;
    for (const ref of ids(dados[campo])) {
      const l = selecionados.get(ref);
      if (!presentes.has(ref)) erros.push('Referência fora do lote · ' + ref);
      else if (!l) continue;
      relevante = true;
      if (!l) continue;
      if (!atuais.includes(ref)) novos.push(ref);
      if (tipo === 'conquistas' && anterior) {
        const ausentes = edicoesAusentes(edicoes, l.proposta, anterior);
        if (ausentes.length) erros.push(ref + ' · Faltam edições em ' + ausentes.map(nome).join(', '));
      }
    }
    if (novos.length && pai?.terreno !== undefined) erros.push('Região em blocos disponível para leitura.');
    if (tipo === 'conquistas' && anterior?.edicoes !== undefined &&
      (!ids(anterior.edicoes).length || ids(anterior.edicoes).some(id => !edicoes.some(e => e.id === id)))) {
      erros.push('Revise as edições da conquista.');
    }
    const selecionada = relevante && ajustes.atualizacoes && !ajustes.ignorados.has(chave);
    const linha = { tipo, dados, chave, campo, anterior, pai, novos, erros, selecionada };
    const destino = [tipo, dados.capitulo, id].join('/');
    const anteriorLote = repetidos.get(destino);
    if (selecionada && anteriorLote) {
      erros.push('Destino repetido. Reúna as referências em um registro.');
      anteriorLote.erros.push('Destino repetido. Reúna as referências em um registro.');
    }
    if (selecionada) repetidos.set(destino, linha);
    return linha;
  });
}

function vincular(p: ProjetoDeGuia, v: Associacao) {
  const { anterior, dados, campo, novos } = v;
  const valores = [...ids(anterior![campo]), ...novos];
  if (v.tipo === 'conquistas') return guardarRegistro(p, 'conquistas', anterior, { listas: valores });
  if (v.tipo === 'marcadores') {
    const regiao = itens(mapaDe(p).regioes).find(r => r.identificador === dados.regiao)!;
    return guardarPonto(p, regiao, anterior, { ...anterior, itens: valores });
  }
  const capitulo = itens(fichaDe(p.rascunho).capitulos).find(c => c.id === (dados.capitulo ?? dados.id))!;
  return v.tipo === 'capitulos' ? alterarCapitulo(p, capitulo, { listas: valores }) :
    alterarPasso(p, capitulo, anterior!, { itens: valores });
}

export function revisarChecklist(p: ProjetoDeGuia, lote: LoteChecklist, ajustes: AjustesChecklist) {
  const ficha = fichaDe(p.rascunho);
  const indice = indexarChecklist(p);
  const erros: string[] = [];
  if (identificarGuia(p) !== lote.jogo.id) erros.push('O ID do jogo precisa coincidir com o do projeto.');
  if (!objeto(p.rascunho.guia.ficha) || ficha.listas !== undefined && (!Array.isArray(ficha.listas) || ficha.listas.length !== indice.listas.length) ||
    indice.listas.some(l => l.itens !== undefined && (!Array.isArray(l.itens) || itens(l.itens).length !== l.itens.length))) {
    erros.push('Corrija a estrutura das listas existentes.');
  }
  const objetivos = indice.listas.flatMap(l => itens(l.itens));
  if (indexarIds(indice.listas).size !== indice.listas.length || indexarIds(objetivos).size !== objetivos.length) {
    erros.push('Resolva os IDs inválidos ou repetidos no projeto.');
  }
  const listas = revisarListas(p, indice, lote, ajustes);
  const linhas = listas.flatMap(l => [l, ...l.itens]);
  const vinculos = revisarVinculos(p, lote, listas, ajustes);
  const enderecos = new Set(itens(ficha.fontes).map(f => enderecoDeFonte(f.endereco)));
  const fontes = lote.fontes.filter(f => {
    const url = enderecoDeFonte(f.endereco);
    if (enderecos.has(url)) return false;
    enderecos.add(url);
    return true;
  });
  const escolhidas = linhas.filter(l => l.selecionada);
  const associacoes = vinculos.filter(v => v.selecionada);
  const conflitos = [...escolhidas, ...associacoes].filter(v => v.erros.length).length;
  const alteracoes = escolhidas.filter(l => l.alterada).length + associacoes.filter(v => v.novos.length).length +
    (ajustes.fontes ? fontes.length : 0);
  let novo = p;
  if (!erros.length && !conflitos && alteracoes) {
    try {
      if (escolhidas.some(l => l.alterada)) {
        const resultado = mesclar(indice.listas, listas.map(l => ({
          ...l, alterada: l.alterada || l.itens.some(v => v.selecionada && v.alterada),
        })), ajustes.posicoes.get('listas'));
        novo = salvarChecklist(p, resultado);
      }
      for (const v of associacoes) if (v.novos.length) novo = vincular(novo, v);
      if (ajustes.fontes && fontes.length) {
        if (ficha.fontes !== undefined && !Array.isArray(ficha.fontes)) throw new Error('Revise as fontes existentes.');
        novo = alterarGeral(novo, 'ficha', { fontes: [...(ficha.fontes ?? []), ...fontes.map(f => ({ ...f, grupo: 'jogo' }))] });
      }
    } catch (erro) {
      novo = p;
      erros.push(mensagemDeErro(erro));
    }
  }
  return { listas, linhas, vinculos, fontes, conflitos, alteracoes, erros, novo };
}

export function aplicarChecklist(revisao: ReturnType<typeof revisarChecklist>) {
  if (revisao.erros.length || revisao.conflitos || !revisao.alteracoes) throw new Error('Revise a seleção e os conflitos.');
  if (new TextEncoder().encode(serializarProjeto(revisao.novo)).length > 128 * 1024 * 1024) {
    throw new Error('O lote ultrapassaria o limite de 128 MiB do projeto.');
  }
  return revisao.novo;
}
