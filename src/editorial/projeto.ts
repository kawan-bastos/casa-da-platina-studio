import { ehIdentificador } from '../validacao-do-guia-online.ts';
import { cartografiaValida, type CartografiaEditorial } from './intercambio-marcadores.ts';
import { revisaoEditorialValida, type Conferencia } from './conferencia.ts';
import { bibliotecaValida, type RegistroDeMidia } from './biblioteca.ts';
import { escreverJson, lerJson, objeto, type Json, type ObjetoJson } from './json.ts';

export const revisaoDoContrato = 'b6020645d944047829c8f04c8f45bf6b5e5da891';
const formatoDoProjeto = 'casa-da-platina-studio';
const cabecalho = { formato: formatoDoProjeto, versaoProjeto: 1, revisaoContrato: revisaoDoContrato } as const;

export type DadosDoGuia = {
  guia: ObjetoJson;
  catalogo?: ObjetoJson;
  mapa?: ObjetoJson;
};

type CabecalhoDoProjeto = Omit<typeof cabecalho, 'revisaoContrato'> & { revisaoContrato: string };

export type ProjetoDeGuia = CabecalhoDoProjeto & {
  tipo: 'guia';
  rascunho: DadosDoGuia;
  biblioteca?: RegistroDeMidia[];
  cartografia?: CartografiaEditorial;
  revisaoEditorial?: Conferencia[];
  urlsConfirmadas?: string[];
  conferencia?: { instrucoes?: string; midias?: string; autorizacao?: string };
  original?: DadosDoGuia;
  // IDs atribuídos a passos importados sem identidade explícita, somente no projeto local.
  passosIdentificados?: string[];
  idSugerido?: string;
  origem?: { guia: string; catalogo?: string; mapa?: string };
};

const formatosDeLeitura = ['guia legado', 'pacote local instalável', 'formato desconhecido'] as const;
export type ProjetoDeLeitura = CabecalhoDoProjeto & {
  tipo: 'leitura';
  formatoOrigem: typeof formatosDeLeitura[number];
  origem: string;
  original: Json;
};

export type Projeto = ProjetoDeGuia | ProjetoDeLeitura;

export function criarProjeto(id: string, titulo: string): ProjetoDeGuia {
  if (!ehIdentificador(id)) throw new Error('Use até 100 letras minúsculas, números e hífens entre segmentos no ID.');
  if (!titulo.trim()) throw new Error('Informe o nome do jogo.');
  return {
    ...cabecalho,
    tipo: 'guia',
    rascunho: {
      catalogo: { id, titulo: titulo.trim(), versao: '1.0.0', ficha: { formato: 1 } },
      guia: { ficha: { preparacao: { blocos: [] }, edicoes: [], expansoes: [], capitulos: [], conquistas: [], listas: [] } },
    },
  };
}

const legados = new Set<Json>(['the-witcher-3', 'cuphead', 'silent-hill-2-remake']);

export function importarGuia(texto: string, nome: string): Projeto {
  const original = lerJson(texto);
  if (objeto(original)) {
    if (original.formato === formatoDoProjeto) throw new Error('Use “Abrir projeto” para arquivos do Studio.');
    const legado = legados.has(original.id) || original.versao_esquema === 1 && Object.hasOwn(original, 'guia')
      || !Object.hasOwn(original, 'ficha') && ['iconesDaPlatina', 'introducaoDoRoteiro', 'etapas']
        .some((chave) => Object.hasOwn(original, chave));
    if (!legado && !Object.hasOwn(original, 'manifesto')) {
      if (Object.hasOwn(original, 'mapa') && !Object.hasOwn(original, 'ficha') || Array.isArray(original.guias)
        || objeto(original.ficha) && original.ficha.formato === 1 && !Object.hasOwn(original, 'versao_esquema')) {
        throw new Error('Este arquivo é complementar. Importe o guia primeiro e adicione o catálogo ou o mapa no projeto.');
      }
      if (Object.hasOwn(original, 'ficha') && (original.versao_esquema === undefined || original.versao_esquema === 2)) {
        const sugerido = /^guia-([a-z0-9-]+)\.json$/i.exec(nome)?.[1];
        return {
          ...cabecalho,
          tipo: 'guia',
          // As edições substituem somente os objetos nos caminhos que mudam.
          rascunho: { guia: original },
          original: { guia: original },
          origem: { guia: nome },
          ...(ehIdentificador(sugerido) && { idSugerido: sugerido }),
        };
      }
    }
    const formatoOrigem = Object.hasOwn(original, 'manifesto') ? 'pacote local instalável'
      : legado ? 'guia legado' : 'formato desconhecido';
    return { ...cabecalho, tipo: 'leitura', formatoOrigem, origem: nome, original };
  }
  return { ...cabecalho, tipo: 'leitura', formatoOrigem: 'formato desconhecido', origem: nome, original };
}

export function identificarGuia(projeto: ProjetoDeGuia) {
  return [projeto.rascunho.catalogo?.id, projeto.rascunho.guia.id, projeto.idSugerido].find(ehIdentificador);
}

function dadosDoGuia(valor: unknown): valor is DadosDoGuia {
  return objeto(valor) && objeto(valor.guia) && Object.hasOwn(valor.guia, 'ficha')
    && (valor.catalogo === undefined || objeto(valor.catalogo)) && (valor.mapa === undefined || objeto(valor.mapa));
}

function conferenciaValida(valor: unknown) {
  return valor === undefined || objeto(valor) && ['instrucoes', 'midias', 'autorizacao']
    .every(campo => valor[campo] === undefined || typeof valor[campo] === 'string');
}

export function abrirProjeto(texto: string): Projeto {
  const valor = lerJson(texto);
  if (!objeto(valor) || valor.formato !== formatoDoProjeto) throw new Error('Selecione um projeto da Casa da Platina Studio.');
  if (valor.versaoProjeto !== cabecalho.versaoProjeto) throw new Error('Esta versão de projeto ainda não é suportada pelo Studio.');
  const origem = valor.origem;
  if (typeof valor.revisaoContrato === 'string' && /^[0-9a-f]{40}$/.test(valor.revisaoContrato)) {
    if (valor.tipo === 'guia' && dadosDoGuia(valor.rascunho)
      && conferenciaValida(valor.conferencia)
      && cartografiaValida(valor.cartografia)
      && revisaoEditorialValida(valor.revisaoEditorial)
      && (valor.urlsConfirmadas === undefined || Array.isArray(valor.urlsConfirmadas)
        && valor.urlsConfirmadas.every(url => typeof url === 'string'))
      && (valor.original === undefined || dadosDoGuia(valor.original))
      && (valor.passosIdentificados === undefined || Array.isArray(valor.passosIdentificados)
        && valor.passosIdentificados.every(v => typeof v === 'string'))
      && (valor.idSugerido === undefined || ehIdentificador(valor.idSugerido))
      && (origem === undefined || objeto(origem) && typeof origem.guia === 'string'
        && (origem.catalogo === undefined || typeof origem.catalogo === 'string')
        && (origem.mapa === undefined || typeof origem.mapa === 'string'))) {
      if (!bibliotecaValida(valor.biblioteca)) throw new Error('A biblioteca do projeto contém uma imagem corrompida ou um registro inválido.');
      return valor as unknown as ProjetoDeGuia;
    }
    if (valor.tipo === 'leitura' && typeof origem === 'string' && Object.hasOwn(valor, 'original')
      && formatosDeLeitura.some((formato) => formato === valor.formatoOrigem)) {
      return valor as unknown as ProjetoDeLeitura;
    }
  }
  throw new Error('O projeto está incompleto ou tem campos internos inválidos.');
}

export function serializarProjeto(projeto: Projeto) {
  return escreverJson({ ...projeto, revisaoContrato: revisaoDoContrato });
}
