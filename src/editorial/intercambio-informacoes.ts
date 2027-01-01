import { colecoesOficiais } from '../contrato-dos-guias/catalogo.ts';
import { gruposDeFontesDaFicha } from '../contrato-dos-guias/ficha.ts';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehIdentificador, ehTexto, temTextos } from '../validacao-do-guia-online.ts';
import { erroEstimativa, objetoOuVazio, plataformas } from './editores.ts';
import { conferirObjeto, conferirTamanho, lista } from './intercambio-roteiro.ts';
import { lerSemRepeticoes, objeto, type Json, type ObjetoJson } from './json.ts';
import { enderecoDeFonte } from './referencias.ts';

export const secoesInformacoes = [
  'Informações gerais', 'Catálogo', 'Sobre a platina', 'Informações do jogo',
  'Preparação', 'Recomendações', 'Plano de ação', 'Imagens', 'Galeria', 'Fontes e créditos',
] as const;
export type SecaoInformacoes = typeof secoesInformacoes[number];
type Regra = (valor: Json) => boolean;
type Campo = {
  caminho: string;
  secao: SecaoInformacoes;
  rotulo: string;
  validar: Regra;
  lista?: boolean;
  curadoria?: boolean;
};

const imagem = (v: Json) => ehMidiaDeGuiaOficial(v) || typeof v === 'string' && /^studio:[0-9a-f]{32}$/.test(v);
const estimativa = (limite: number): Regra => v => objeto(v) && !erroEstimativa(v, limite)
  && Object.keys(v).every(k => k === 'minimo' || k === 'maximo');
const registro = (regras: Record<string, Regra>, opcionais: string[] = []): Regra => v =>
  objeto(v) && Object.keys(v).every(k => Object.hasOwn(regras, k))
  && Object.entries(regras).every(([k, regra]) => opcionais.includes(k) && v[k] === undefined || regra(v[k]));
const bloco = { titulo: ehTexto, paragrafos: temTextos };
const fonte = (v: Json) => !!enderecoDeFonte(v);
const campo = (caminho: string, secao: SecaoInformacoes, rotulo: string, validar: Regra = ehTexto,
  opcoes: Pick<Campo, 'lista' | 'curadoria'> = {}): Campo => ({ caminho, secao, rotulo, validar, ...opcoes });
const porItem = { lista: true };
const curadoria = { curadoria: true };

export const camposInformacoes = [
  campo('catalogo.titulo', 'Informações gerais', 'Título do jogo'),
  campo('ficha.descricao', 'Informações gerais', 'Descrição completa'),
  campo('catalogo.ficha.resumo', 'Catálogo', 'Resumo do catálogo'),
  campo('catalogo.ficha.colecao', 'Catálogo', 'Coleção', v => colecoesOficiais.some(c => c === v), curadoria),
  campo('catalogo.ficha.destaque', 'Catálogo', 'Destaque', v => v === true, curadoria),
  campo('catalogo.ficha.plataformasDeBusca', 'Catálogo', 'Plataformas de busca', temTextos),
  campo('catalogo.estimativas.dificuldade', 'Sobre a platina', 'Dificuldade', estimativa(10)),
  campo('catalogo.estimativas.tempo', 'Sobre a platina', 'Tempo em horas', estimativa(10000)),
  campo('catalogo.semPerdiveis', 'Sobre a platina', 'Sem perdíveis', v => typeof v === 'boolean'),
  campo('catalogo.ficha.fonteDaDificuldade', 'Sobre a platina', 'Fonte da dificuldade', registro({ nome: ehTexto, url: fonte })),
  campo('ficha.sobrePlatina', 'Sobre a platina', 'Parágrafo', ehTexto, porItem),
  campo('ficha.informacoes', 'Informações do jogo', 'Informação', registro({ titulo: ehTexto, texto: ehTexto }), porItem),
  campo('ficha.preparacao.aviso', 'Preparação', 'Aviso inicial'),
  campo('ficha.preparacao.blocos', 'Recomendações', 'Bloco', registro({ ...bloco, grupo: v => v === 'acompanhamento' }, ['grupo']), porItem),
  campo('ficha.preparacao.plano', 'Plano de ação', 'Ação', registro(bloco), porItem),
  campo('catalogo.ficha.imagem', 'Imagens', 'Capa vertical do catálogo', imagem),
  campo('catalogo.ficha.arte', 'Imagens', 'Arte panorâmica do catálogo', imagem),
  campo('ficha.capa', 'Imagens', 'Capa vertical da ficha', imagem),
  campo('ficha.arte', 'Imagens', 'Arte panorâmica da ficha', imagem),
  campo('ficha.capturas', 'Galeria', 'Captura', registro({ imagem, descricao: ehTexto }), porItem),
  campo('ficha.justificativaDasCapturas', 'Galeria', 'Justificativa da galeria reduzida'),
  campo('ficha.fontes', 'Fontes e créditos', 'Fonte', registro({
    titulo: ehTexto, endereco: fonte, provedor: ehTexto, grupo: v => gruposDeFontesDaFicha.some(g => g === v),
  }, ['provedor', 'grupo']), porItem),
  campo('ficha.creditosDeMidia', 'Fontes e créditos', 'Crédito de mídia', ehTexto, porItem),
  campo('ficha.validacao.fontes', 'Fontes e créditos', 'Conferência das fontes'),
  campo('ficha.validacao.jogo', 'Fontes e créditos', 'Conferência no jogo'),
  campo('ficha.atualizacoes', 'Informações do jogo', 'Atualização', registro({
    titulo: ehTexto, endereco: fonte, resumo: ehTexto,
    data: v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)),
  }, ['resumo']), porItem),
];

export function valorEm(dados: ObjetoJson, caminho: string): Json | undefined {
  return caminho.split('.').reduce<Json | undefined>((v, k) => objetoOuVazio(v)[k], dados);
}

export function conferirCampo(campo: Campo, valor: Json) {
  if (campo.lista && !Array.isArray(valor)) throw new Error(campo.rotulo + ' · Use uma lista.');
  const valores = campo.lista && Array.isArray(valor) ? valor : [valor];
  if (!valores.length) throw new Error(campo.rotulo + ' · Lista vazia. Omita o campo.');
  return valores;
}

function conferirEstrutura(valor: Json, prefixo: string) {
  const campos = camposInformacoes.filter(c => c.caminho.startsWith(prefixo + '.'));
  const nomes = campos.map(c => c.caminho.slice(prefixo.length + 1).split('.')[0]);
  const dados = conferirObjeto(valor, nomes, prefixo);
  if (!Object.keys(dados).length) throw new Error(prefixo + ' · Omita grupos vazios.');
  for (const [nome, valor] of Object.entries(dados)) {
    const caminho = prefixo + '.' + nome;
    const campo = campos.find(c => c.caminho === caminho);
    if (campo) conferirCampo(campo, valor);
    else conferirEstrutura(valor, caminho);
  }
}

export function lerInformacoes(conteudo: string) {
  conferirTamanho(conteudo);
  const raiz = conferirObjeto(lerSemRepeticoes(conteudo), ['formato', 'versao', 'jogo', 'catalogo', 'ficha'], 'Arquivo');
  if (raiz.formato !== 'informacoes' || raiz.versao !== 1) throw new Error('Use o formato informacoes, versão 1.');
  const jogo = conferirObjeto(raiz.jogo, ['id', 'titulo', 'edicoes', 'expansoes'], 'Jogo');
  if (!ehIdentificador(jogo.id) || jogo.titulo !== undefined && !ehTexto(jogo.titulo)) {
    throw new Error('Informe o ID do jogo e, se disponível, seu título.');
  }
  const edicoes = lista(jogo.edicoes, ['id', 'plataforma', 'rotulo'], 'Edição');
  const expansoes = lista(jogo.expansoes, ['id', 'titulo'], 'Expansão');
  if (edicoes.some(e => !ehIdentificador(e.id) || !ehTexto(e.rotulo) || typeof e.plataforma !== 'string' || !Object.hasOwn(plataformas, e.plataforma))
    || expansoes.some(e => !ehIdentificador(e.id) || !ehTexto(e.titulo))) throw new Error('Confira as edições e expansões de referência.');
  for (const registros of [edicoes, expansoes]) {
    if (new Set(registros.map(r => r.id)).size !== registros.length) throw new Error('IDs de referência repetidos.');
  }
  if (!raiz.catalogo && !raiz.ficha) throw new Error('Inclua pelo menos um campo de catálogo ou ficha.');
  for (const nome of ['catalogo', 'ficha']) {
    if (raiz[nome] === undefined) continue;
    conferirEstrutura(raiz[nome], nome);
  }
  return { jogo, edicoes, expansoes, dados: raiz };
}

export type LoteInformacoes = ReturnType<typeof lerInformacoes>;
