import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { destino, incluirUrl } from './biblioteca.ts';
import { alterarGeral, fichaDe, objetoOuVazio, registros, sincronizarPlataformas, texto } from './editores.ts';
import { camposInformacoes, conferirCampo, valorEm, type LoteInformacoes } from './intercambio-informacoes.ts';
import { jsonEquivalente, objeto, type Json } from './json.ts';
import { alterarPreparacao, guardarBloco } from './preparacao.ts';
import { identificarGuia, type ProjetoDeGuia } from './projeto.ts';
import { chaveDaCaptura, enderecoDeFonte } from './referencias.ts';

type Campo = typeof camposInformacoes[number];
export type Proposta = {
  id: string;
  campo: Campo;
  valor: Json;
  atual?: Json;
  existentes: Json[];
  indice?: number;
  aviso?: string;
  bloqueio?: string;
};

export function dadosEditaveis(p: ProjetoDeGuia) {
  return { ficha: fichaDe(p.rascunho), catalogo: p.rascunho.catalogo ?? {} };
}

function conferirIdentidade(p: ProjetoDeGuia, lote: LoteInformacoes) {
  if (lote.jogo.id !== identificarGuia(p)) throw new Error('O ID do jogo diverge do projeto. Confira o arquivo.');
  const avisos: string[] = [];
  const titulo = p.rascunho.catalogo?.titulo;
  if (lote.jogo.titulo && objetoOuVazio(lote.dados.catalogo).titulo && lote.jogo.titulo !== objetoOuVazio(lote.dados.catalogo).titulo) {
    avisos.push('O título proposto para o catálogo diverge do título de referência do arquivo.');
  }
  if (lote.jogo.titulo && titulo && titulo !== lote.jogo.titulo) {
    avisos.push('O título de referência diverge do catálogo atual. Confira a edição e o nome do jogo.');
  }
  for (const grupo of ['edicoes', 'expansoes'] as const) {
    const atuais = registros(p.rascunho, grupo);
    for (const ref of lote[grupo]) {
      const atual = atuais.find(item => item.id === ref.id);
      if (!atual || Object.entries(ref).some(([k, v]) => atual[k] !== v)) {
        throw new Error('Referência incompatível em ' + grupo + ' · ' + ref.id + '. Confira os registros no editor.');
      }
    }
  }
  if (p.rascunho.catalogo && sincronizarPlataformas(p) !== p) avisos.push('Confira as famílias do catálogo em Plataformas e edições. A importação preserva a cobertura.');
  return avisos;
}

function chave(caminho: string, item: Json) {
  if (caminho === 'ficha.capturas') return chaveDaCaptura(item);
  if (caminho === 'ficha.fontes') return enderecoDeFonte(objetoOuVazio(item).endereco);
  if (caminho === 'ficha.atualizacoes') return objetoOuVazio(item).data + ' ' + enderecoDeFonte(objetoOuVazio(item).endereco);
  if (objeto(item)) return JSON.stringify(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify(item);
}

function conferirImagem(p: ProjetoDeGuia, ref: string) {
  const locais = p.biblioteca?.filter(m => 'dados' in m) ?? [];
  if (ehMidiaDeGuiaOficial(ref)) {
    const url = new URL(ref);
    if (locais.some(m => {
      const alvo = destino(p, m);
      return alvo && alvo.url === url.origin + url.pathname;
    })) return { bloqueio: 'Destino reservado a uma imagem local. Use a referência studio: do projeto.' };
    return { aviso: 'Confira a disponibilidade e a autorização de uso da imagem.' };
  }
  const local = locais.find(m => m.referencia === ref);
  if (!local) return { bloqueio: 'Imagem local ausente da biblioteca deste projeto.' };
  if (!destino(p, local)?.pronto) return { aviso: 'Prepare o destino local antes da publicação.' };
}

function revisarCampo(p: ProjetoDeGuia, campo: Campo, recebido: Json) {
  const { caminho, secao } = campo;
  const dados = dadosEditaveis(p);
  const anterior = valorEm(dados, caminho);
  const existentes = campo.lista && Array.isArray(anterior) ? anterior : [];
  const vistos = new Set<string>();
  const indices = new Map<string, number[]>();
  for (const [i, item] of existentes.entries()) {
    const identidade = chave(caminho, item);
    if (!identidade) continue;
    const posicoes = indices.get(identidade) ?? [];
    posicoes.push(i);
    indices.set(identidade, posicoes);
  }
  const valores = conferirCampo(campo, recebido);
  return valores.map((valor, n) => {
    const proposta: Proposta = { id: caminho + ':' + n, campo, valor, existentes };
    const ref = secao === 'Imagens' ? texto(valor) : texto(objetoOuVazio(valor).imagem);
    if (!campo.validar(valor)) {
      proposta.bloqueio = secao === 'Imagens' || caminho === 'ficha.capturas'
        ? 'Referência inválida ou descrição ausente.' : 'Valor inválido. Confira o formato, os limites e os textos vazios.';
      return proposta;
    }
    if (caminho.startsWith('catalogo.') && !p.rascunho.catalogo) proposta.bloqueio = 'Adicione o catálogo antes de importar este campo.';
    const partes = caminho.split('.');
    for (let i = 1; i < partes.length; i++) {
      const pai = valorEm(dados, partes.slice(0, i).join('.'));
      if (pai !== undefined && !objeto(pai)) proposta.bloqueio = 'Corrija a estrutura existente antes de importar.';
    }
    if (campo.lista && anterior !== undefined && !Array.isArray(anterior)) proposta.bloqueio = 'Corrija a lista existente no editor.';
    if (ref && !proposta.bloqueio) Object.assign(proposta, conferirImagem(p, ref));
    if (caminho === 'catalogo.ficha.plataformasDeBusca' && Array.isArray(valor)) {
      const edicoes = registros(p.rascunho, 'edicoes');
      const permitidas = new Set(edicoes.flatMap(e => [texto(e.rotulo), texto(e.plataforma)]).map(v => v.trim().toLowerCase()));
      if (valor.some(v => !permitidas.has(texto(v).trim().toLowerCase()))) proposta.bloqueio = 'Use apenas famílias ou rótulos de edições cadastradas.';
    }
    if (!campo.lista) {
      proposta.atual = anterior;
      if (caminho.startsWith('catalogo.estimativas.') && objeto(valor) && valor.maximo === undefined && objetoOuVazio(anterior).maximo !== undefined) {
        proposta.aviso = 'O máximo atual será preservado. Confira o intervalo.';
        if (!campo.validar({ ...valor, maximo: objetoOuVazio(anterior).maximo })) proposta.bloqueio = 'O mínimo conflita com o máximo existente. Informe o intervalo completo.';
      }
      if (!proposta.bloqueio && anterior !== undefined && jsonEquivalente(anterior, valor)) proposta.bloqueio = 'Já consta no projeto.';
      return proposta;
    }
    const identidade = chave(caminho, valor)!;
    const iguais = indices.get(identidade) ?? [];
    if (iguais.length) {
      proposta.indice = iguais[0];
      proposta.atual = existentes[iguais[0]];
      if (caminho === 'ficha.capturas' && iguais.length === 1) {
        proposta.aviso = [proposta.aviso, 'Imagem já cadastrada. A seleção atualiza a descrição e permite reorganizar a galeria.'].filter(Boolean).join(' ');
      } else if (!proposta.bloqueio) proposta.bloqueio = 'Referência ou conteúdo já cadastrado. Confira o registro existente.';
    }
    if (vistos.has(identidade)) proposta.bloqueio = 'Duplicado no arquivo.';
    vistos.add(identidade);
    return proposta;
  });
}

export function revisarInformacoes(p: ProjetoDeGuia, lote: LoteInformacoes) {
  const avisos = conferirIdentidade(p, lote);
  const propostas = camposInformacoes.flatMap(campo => {
    const valor = valorEm(lote.dados, campo.caminho);
    return valor === undefined ? [] : revisarCampo(p, campo, valor);
  });
  const imagens = new Set<string>();
  for (const item of propostas) {
    if (item.campo.secao !== 'Imagens' && item.campo.caminho !== 'ficha.capturas') continue;
    const ref = texto(objetoOuVazio(item.valor).imagem ?? item.valor);
    const chave = chaveDaCaptura({ imagem: ref });
    if (chave && imagens.has(chave)) item.aviso = [item.aviso, 'Imagem repetida em outro destino. Confira a orientação e a finalidade.'].filter(Boolean).join(' ');
    if (chave) imagens.add(chave);
  }
  return { base: p, propostas, avisos };
}

export type Revisao = ReturnType<typeof revisarInformacoes>;
export type SelecaoInformacoes = Map<string, number | undefined>;

export function permiteAtualizar(item: Proposta) {
  return ['ficha.sobrePlatina', 'ficha.informacoes', 'ficha.preparacao.blocos', 'ficha.preparacao.plano'].includes(item.campo.caminho);
}

function aplicarCampo(p: ProjetoDeGuia, item: Proposta, alvo?: number) {
  const { campo, valor } = item;
  const { caminho } = campo;
  const [raiz, grupo, filho] = caminho.split('.');
  const dados = dadosEditaveis(p);
  const atual = valorEm(dados, caminho);
  const ref = campo.secao === 'Imagens' ? texto(valor) : texto(objetoOuVazio(valor).imagem);
  if (item.indice === undefined && ehMidiaDeGuiaOficial(ref)) p = incluirUrl(p, ref);
  let novo = objeto(atual) && objeto(valor) ? { ...atual, ...valor } : valor;
  if (campo.lista) {
    const lista = Array.isArray(atual) ? atual.slice() : [];
    const indice = item.indice ?? alvo;
    if (indice !== undefined && (!Number.isInteger(indice) || indice < 0 || indice >= item.existentes.length
      || lista[indice] !== item.existentes[indice])) throw new Error('Escolha um registro atual diferente para cada atualização.');
    if (grupo === 'preparacao' && (filho === 'blocos' || filho === 'plano')) {
      const anterior = indice === undefined ? undefined : objetoOuVazio(lista[indice]);
      const bloco = objetoOuVazio(valor);
      return guardarBloco(p, filho, anterior, bloco);
    }
    if (indice === undefined) lista.push(valor);
    else if (grupo === 'capturas') {
      if (objetoOuVazio(lista[indice]).descricao === objetoOuVazio(valor).descricao) return p;
      lista[indice] = { ...objetoOuVazio(lista[indice]), descricao: objetoOuVazio(valor).descricao };
    } else lista[indice] = objeto(lista[indice]) && objeto(valor) ? { ...objetoOuVazio(lista[indice]), ...valor } : valor;
    novo = lista;
  }
  if (raiz === 'catalogo' && grupo === 'ficha') return alterarGeral(p, 'resumo', { [filho]: novo });
  if (grupo === 'preparacao') return alterarPreparacao(p, { [filho]: novo });
  if (filho) {
    const pai = objetoOuVazio(valorEm(dados, raiz + '.' + grupo));
    novo = { ...pai, [filho]: novo };
  }
  return alterarGeral(p, raiz === 'catalogo' ? 'catalogo' : 'ficha', { [grupo]: novo });
}

export function aplicarInformacoes(p: ProjetoDeGuia, revisao: Revisao, selecao: SelecaoInformacoes) {
  if (p !== revisao.base) throw new Error('O projeto mudou. Analise o JSON novamente.');
  let novo = p;
  const alvos = new Set<string>();
  for (const item of revisao.propostas) {
    if (!selecao.has(item.id)) continue;
    if (item.bloqueio) throw new Error(item.bloqueio);
    const alvo = selecao.get(item.id);
    if (alvo !== undefined) {
      const chave = item.campo.caminho + ':' + alvo;
      if (alvos.has(chave) || !permiteAtualizar(item)) {
        throw new Error('Escolha um registro diferente para cada atualização.');
      }
      alvos.add(chave);
    }
    novo = aplicarCampo(novo, item, alvo);
  }
  const capturas = revisao.propostas.filter(item => item.campo.caminho === 'ficha.capturas' && selecao.has(item.id));
  if (!capturas.length) return novo;
  const lista = fichaDe(novo.rascunho).capturas;
  if (!Array.isArray(lista)) throw new Error('Confira a galeria.');
  // A ordem escolhida ocupa apenas as posições selecionadas e as novas posições.
  let proxima = capturas[0].existentes.length;
  const posicoes = capturas.map(item => item.indice ?? proxima++);
  const ordenada = lista.slice();
  posicoes.slice().sort((a, b) => a - b).forEach((posicao, i) => { ordenada[posicao] = lista[posicoes[i]]; });
  return jsonEquivalente(lista, ordenada) ? novo : alterarGeral(novo, 'ficha', { capturas: ordenada });
}
