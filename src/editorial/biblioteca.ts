import { ehMidiaDeGuiaOficial, raizDasMidiasOficiais } from '../midias-dos-guias-oficiais.ts';
import { ehIdentificador, ehTexto, ehVideoDoGuia } from '../validacao-do-guia-online.ts';
import { objeto, type Json } from './json.ts';
import { identificarGuia, type DadosDoGuia, type ProjetoDeGuia } from './projeto.ts';
import { gerarId, texto } from './editores.ts';
import { excedeDimensoes } from './dimensoes-imagem.ts';

export type ImagemLocal = { referencia: string; nome: string; dados: string; preparadaPara?: string };
export type RegistroDeMidia = ImagemLocal | { referencia: string };
export type Uso = { caminho: string; tipo: string };
export type Midia = {
  referencia: string;
  nome: string;
  usos: Uso[];
  importada: boolean;
  usosAnteriores?: Uso[];
  local?: ImagemLocal;
  video?: boolean;
  invalida: boolean;
  colisao?: boolean;
};

const limite = 12 * 1024 * 1024;
const limiteTotal = 32 * 1024 * 1024;
const identificador = /^studio:[0-9a-f]{32}$/;
const extensao = /\.(png|jpe?g|webp|avif)$/i;

export function formato(nome: string) {
  const tipo = extensao.exec(nome)?.[1].toLowerCase();
  return tipo === 'jpg' ? 'jpeg' : tipo;
}

export function tamanho(dados: string) {
  return dados.length * 3 / 4 - (dados.endsWith('==') ? 2 : dados.endsWith('=') ? 1 : 0);
}

function imagemValida(item: ImagemLocal) {
  const { nome, dados, referencia, preparadaPara } = item;
  if (!identificador.test(referencia) || typeof nome !== 'string' || nome.length > 255 ||
    /[\\/:*?"<>|\x00-\x1f]/.test(nome) || !formato(nome) || typeof dados !== 'string' ||
    !dados.length || dados.length % 4 || tamanho(dados) > limite ||
    (preparadaPara !== undefined && !ehIdentificador(preparadaPara))) return false;
  try {
    const bytes = atob(dados);
    if (btoa(bytes) !== dados) return false;
    if (excedeDimensoes(bytes, formato(nome))) return false;
    switch (formato(nome)) {
      case 'png': return bytes.startsWith('\x89PNG\r\n\x1a\n') && bytes.endsWith('IEND\xaeB\x60\x82');
      case 'jpeg': return bytes.startsWith('\xff\xd8\xff') && bytes.endsWith('\xff\xd9');
      case 'webp': {
        if (bytes.length < 12 || !bytes.startsWith('RIFF') || bytes.slice(8, 12) !== 'WEBP') return false;
        const tamanhoRiff = bytes.charCodeAt(4) + bytes.charCodeAt(5) * 256
          + bytes.charCodeAt(6) * 65536 + bytes.charCodeAt(7) * 16777216;
        return tamanhoRiff === bytes.length - 8;
      }
      case 'avif': return bytes.slice(4, 12) === 'ftypavif';
      default: return false;
    }
  } catch { return false; }
}

export function bibliotecaValida(valor: unknown) {
  if (valor === undefined) return true;
  if (!Array.isArray(valor)) return false;
  let total = 0;
  const vistos = new Set<string>();
  for (const item of valor) {
    if (!objeto(item) || typeof item.referencia !== 'string' || vistos.has(item.referencia)) return false;
    vistos.add(item.referencia);
    if ('dados' in item) {
      if (typeof item.nome !== 'string' || typeof item.dados !== 'string' ||
        (item.preparadaPara !== undefined && !ehIdentificador(item.preparadaPara)) ||
        !imagemValida({ nome: item.nome, dados: item.dados, referencia: item.referencia })) return false;
      total += tamanho(texto(item.dados));
      if (total > limiteTotal) return false;
    } else if (!ehMidiaDeGuiaOficial(item.referencia)) return false;
  }
  return true;
}

export function arquivoDaImagem(item: ImagemLocal) {
  const bytes = Uint8Array.from(atob(item.dados), c => c.charCodeAt(0));
  return new Blob([bytes], { type: 'image/' + formato(item.nome) });
}

export function incluirImagem(projeto: ProjetoDeGuia, arquivo: Pick<ImagemLocal, 'nome' | 'dados'>) {
  const biblioteca = projeto.biblioteca ?? [];
  const referencia = 'studio:' + crypto.randomUUID().replaceAll('-', '');
  const local = { ...arquivo, referencia };
  if (!imagemValida(local)) throw new Error('A imagem está incompleta, tem formato ou nome inválido ou excede 12 MiB ou 40 megapixels.');
  const total = biblioteca.reduce((soma, item) => soma + ('dados' in item ? tamanho(item.dados) : 0), tamanho(arquivo.dados));
  if (total > limiteTotal) throw new Error('A biblioteca local excederia 32 MiB. Remova imagens sem uso antes de importar.');
  if (biblioteca.some(item => item.referencia === referencia)) throw new Error('Identificador já utilizado. Tente novamente.');
  return { local, projeto: { ...projeto, biblioteca: [...biblioteca, local] } };
}

export function incluirUrl(projeto: ProjetoDeGuia, referencia: string) {
  if (!ehMidiaDeGuiaOficial(referencia)) throw new Error('Use uma URL HTTPS de imagem aceita pela Casa da Platina.');
  if (projeto.biblioteca?.some(item => 'dados' in item && destino(projeto, item)?.url === referencia)) {
    throw new Error('O endereço corresponde a um destino local. Selecione a imagem do projeto.');
  }
  if (projeto.biblioteca?.some(item => item.referencia === referencia)) return projeto;
  return { ...projeto, biblioteca: [...(projeto.biblioteca ?? []), { referencia }] };
}

export function destino(projeto: ProjetoDeGuia, local: ImagemLocal) {
  const id = identificarGuia(projeto);
  if (!id) return;
  const base = gerarId(local.nome.replace(extensao, ''), new Set());
  const nome = base + '-' + local.referencia.slice(7) + '.' + formato(local.nome);
  const caminho = 'midias/' + id + '/' + nome;
  return { caminho: 'conteudo/' + caminho, url: raizDasMidiasOficiais + id + '/' + nome, pronto: local.preparadaPara === id };
}

const campos: [RegExp, string][] = [
  [/^\/catalogo\/ficha\/imagem$/, 'Catálogo · capa'],
  [/^\/catalogo\/ficha\/arte$/, 'Catálogo · panorama'],
  [/^\/ficha\/capa$/, 'Ficha · capa'],
  [/^\/ficha\/arte$/, 'Ficha · panorama'],
  [/^\/ficha\/capturas\/\d+\/imagem$/, 'Galeria'],
  [/^\/ficha\/conquistas\/\d+\/icone$/, 'Conquista'],
  [/^\/ficha\/capitulos\/\d+\/passos\/\d+\/foto\/imagem$/, 'Roteiro · foto'],
  [/^\/ficha\/capitulos\/\d+\/passos\/\d+\/video\/video$/, 'Roteiro · vídeo'],
  [/^\/mapa\/regioes\/\d+\/imagem$/, 'Mapa · região'],
  [/^\/mapa\/camadas\/\d+\/icone$/, 'Mapa · camada'],
  [/^\/mapa\/regioes\/\d+\/marcadores\/\d+\/icone$/, 'Mapa · marcador'],
];

export function percorrer(dados: DadosDoGuia, visitar: (valor: Json, caminho: string, pai: Json) => void) {
  const pilha: { valor: Json; caminho: string; pai: Json }[] = [];
  pilha.push({ valor: dados.guia, caminho: '', pai: null });
  if (dados.catalogo) pilha.push({ valor: dados.catalogo, caminho: '/catalogo', pai: null });
  if (dados.mapa) pilha.push({ valor: dados.mapa, caminho: '', pai: null });
  while (pilha.length) {
    const { valor, caminho, pai } = pilha.pop()!;
    visitar(valor, caminho, pai);
    if (objeto(valor) || Array.isArray(valor)) {
      if (objeto(valor)) {
        const campo = caminho.endsWith('/video') ? 'video' : 'imagem';
        if (!Object.hasOwn(valor, campo) && /\/(?:capturas\/\d+|foto|video|regioes\/\d+)$/.test(caminho)
          && campos.some(([padrao]) => padrao.test(caminho + '/' + campo))) {
          visitar(null, caminho + '/' + campo, valor);
        }
      }
      for (const [chave, filho] of Object.entries(valor)) {
        pilha.push({ valor: filho, caminho: caminho + '/' + chave.replaceAll('~', '~0').replaceAll('/', '~1'), pai: valor });
      }
    }
  }
}

function nomeDaUrl(ref: string) {
  try { return new URL(ref).pathname.split('/').pop() || ref; } catch { return ref; }
}

function chaveDeDestino(url: string) {
  const { origin, pathname } = new URL(url);
  return origin + pathname;
}

export function indexarMidias(projeto: ProjetoDeGuia, incluirRemovidas = false) {
  const indice = new Map<string, Midia>();
  const originais = new Map<string, Uso[]>();
  const aliases = new Map<string, string>();
  if (projeto.original) percorrer(projeto.original, (valor, caminho) => {
    if (typeof valor !== 'string' || !valor) return;
    const tipo = campos.find(([padrao]) => padrao.test(caminho))?.[1];
    if (!tipo && (!valor.startsWith('https:') || !ehMidiaDeGuiaOficial(valor))) return;
    const chave = tipo === 'Roteiro · vídeo' ? 'youtube:' + valor : valor;
    const usos = originais.get(chave) ?? [];
    usos.push({ caminho, tipo: tipo ?? 'Campo adicional' });
    originais.set(chave, usos);
  });
  for (const item of projeto.biblioteca ?? []) {
    const local = 'dados' in item ? item : undefined;
    const ref = item.referencia;
    const url = local && destino(projeto, local)?.url;
    if (url) aliases.set(url, ref);
    indice.set(ref, { referencia: ref, nome: local?.nome ?? nomeDaUrl(ref), usos: [], local,
      importada: originais.has(ref), usosAnteriores: originais.get(ref), invalida: false });
  }
  percorrer(projeto.rascunho, (valor, caminho, pai) => {
    const ref = texto(valor);
    if (!ref && (objeto(valor) || Array.isArray(valor))) return;
    if (!/\/(imagem|video|icone|arte|capa)$/.test(caminho) && !indice.has(ref) && !aliases.has(ref)
      && !identificador.test(ref) && !ref.startsWith('https:')) return;
    const tipo = campos.find(([padrao]) => padrao.test(caminho))?.[1];
    if (!tipo && !indice.has(ref) && !aliases.has(ref) && !identificador.test(ref) && !ehMidiaDeGuiaOficial(ref)) return;
    if (!ref && tipo === 'Mapa · região' && objeto(pai) && pai.terreno) return;
    const video = tipo === 'Roteiro · vídeo';
    const chave = video ? 'youtube:' + ref : ref;
    const midia = indice.get(chave) ?? {
      referencia: ref, nome: video ? texto(objeto(pai) && pai.titulo) || ref : nomeDaUrl(ref),
      usos: [], importada: originais.has(chave), usosAnteriores: originais.get(chave), video, invalida: false,
    };
    midia.usos.push({ caminho, tipo: tipo ?? 'Campo adicional' });
    midia.invalida ||= video ? !ehVideoDoGuia(pai) || objeto(pai) && pai.resumo !== undefined && !ehTexto(pai.resumo)
      : !midia.local && !ehMidiaDeGuiaOficial(ref);
    indice.set(chave, midia);
    const alias = aliases.get(ref) ?? (ehMidiaDeGuiaOficial(ref) ? aliases.get(chaveDeDestino(ref)) : undefined);
    if (alias) {
      const local = indice.get(alias)!;
      local.usos.push({ caminho, tipo: 'Destino já referenciado' });
      local.colisao = true;
    }
  });
  for (const midia of indice.values()) {
    if (!midia.referencia.startsWith('https:') || !ehMidiaDeGuiaOficial(midia.referencia)) continue;
    const ref = aliases.get(chaveDeDestino(midia.referencia));
    if (ref) indice.get(ref)!.colisao = true;
  }
  if (incluirRemovidas) {
    for (const [chave, usosAnteriores] of originais) {
      if (indice.has(chave)) continue;
      const video = chave.startsWith('youtube:');
      const referencia = video ? chave.slice(8) : chave;
      indice.set(chave, { referencia, nome: nomeDaUrl(referencia), usos: [], importada: true, usosAnteriores, video, invalida: false });
    }
  }
  return [...indice.values()];
}

export function prepararImagem(projeto: ProjetoDeGuia, local: ImagemLocal) {
  const id = identificarGuia(projeto);
  const alvo = destino(projeto, local);
  if (!id || !alvo) throw new Error('Defina o ID do guia primeiro.');
  if (!projeto.biblioteca?.includes(local)) throw new Error('Selecione uma imagem do projeto atual.');
  if (indexarMidias(projeto).some(m => m.local === local && m.colisao)) {
    throw new Error('O destino já aparece no projeto. Resolva a colisão antes de preparar a imagem.');
  }
  return { ...projeto, biblioteca: projeto.biblioteca.map(item => item === local ? { ...local, preparadaPara: id } : item) };
}

export function removerMidia(projeto: ProjetoDeGuia, referencia: string) {
  const midia = indexarMidias(projeto).find(m => m.referencia === referencia && !m.video);
  if (!midia || midia.usos.length) throw new Error('Resolva os vínculos da mídia antes de remover o registro.');
  return { ...projeto, biblioteca: projeto.biblioteca?.filter(item => item.referencia !== referencia) };
}

// A projeção opera em uma cópia e mantém os objetos brutos do projeto e da referência.
export function projetarMidias(projeto: ProjetoDeGuia, preservarPendentes = false): DadosDoGuia {
  const locais = new Map<string, string>();
  for (const item of projeto.biblioteca ?? []) {
    if ('dados' in item) {
      const alvo = destino(projeto, item);
      if (alvo?.pronto) locais.set(item.referencia, alvo.url);
      else if (!preservarPendentes) locais.set(item.referencia, '');
    }
  }
  if (!locais.size) return projeto.rascunho;
  return substituirReferencias(projeto.rascunho, ref => locais.get(ref) ?? ref);
}

export function substituirReferencias(dados: DadosDoGuia, resolver: (ref: string, caminho: string) => string): DadosDoGuia {
  function projetar(valor: Json, caminho: string): Json {
    if (typeof valor === 'string' && campos.some(([padrao]) => padrao.test(caminho))) {
      return resolver(valor, caminho);
    }
    // Os campos oficiais de mídia ficam a até oito níveis da raiz.
    if (caminho.split('/').length > 9) return valor;
    if (Array.isArray(valor)) {
      const itens = valor.map((item, i) => projetar(item, caminho + '/' + i));
      return itens.some((item, i) => item !== valor[i]) ? itens : valor;
    }
    if (objeto(valor)) {
      let copia: typeof valor | undefined;
      for (const [campo, filho] of Object.entries(valor)) {
        const novo = projetar(filho, caminho + '/' + campo.replaceAll('~', '~0').replaceAll('/', '~1'));
        if (novo !== filho) {
          copia ??= { ...valor };
          copia[campo] = novo;
        }
      }
      return copia ?? valor;
    }
    return valor;
  }
  const { guia, catalogo, mapa } = dados;
  return { guia: projetar(guia, '') as typeof guia, catalogo: catalogo && projetar(catalogo, '/catalogo') as typeof catalogo,
    mapa: mapa && projetar(mapa, '') as typeof mapa };
}

export function pendenciasDeMidia(projeto: ProjetoDeGuia, indice = indexarMidias(projeto)) {
  const usadas = indice.filter(m => m.usos.length);
  const pendencias: string[] = [];
  if (usadas.some(m => m.colisao)) pendencias.push('Há destinos locais em conflito com referências do projeto. Resolva os vínculos antes de publicar.');
  if (usadas.some(m => m.invalida)) pendencias.push('Há referências de mídia ausentes ou inválidas.');
  if (usadas.some(m => m.local && !destino(projeto, m.local)?.pronto)) {
    pendencias.push('Imagens locais sem destino preparado saem com endereço vazio nas cópias JSON.');
  }
  if (usadas.some(m => m.local && destino(projeto, m.local)?.pronto)) {
    pendencias.push('As cópias JSON incluem os destinos preparados. Entregue os arquivos autorizados separadamente.');
  }
  return pendencias;
}
