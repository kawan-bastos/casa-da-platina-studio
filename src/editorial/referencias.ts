import { validarPublicacaoDeGuia } from '../contrato-dos-guias/publicacao.ts';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehSegundo, ehTexto } from '../validacao-do-guia-online.ts';
import { texto } from './editores.ts';
import { objeto, type Json } from './json.ts';

function segundos(valor: string) {
  const partes = /^(\d+)$|^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(valor);
  if (!partes || !valor) throw new Error('Use segundos ou um tempo como 1h2m3s.');
  const tempo = partes[1] ? Number(partes[1]) : Number(partes[2] ?? 0) * 3600 + Number(partes[3] ?? 0) * 60 + Number(partes[4] ?? 0);
  if (!ehSegundo(tempo)) throw new Error('Tempo fora do intervalo permitido.');
  return tempo;
}

export function lerYoutube(endereco: string) {
  const erro = 'Use uma URL HTTPS do YouTube com um ID de 11 caracteres.';
  let url: URL;
  try { url = new URL(endereco); } catch { throw new Error(erro); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error(erro);
  const { hostname, pathname, searchParams } = url;
  const youtube = ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(hostname);
  const video = hostname === 'youtu.be' ? /^\/([^/]+)\/?$/.exec(pathname)?.[1]
    : youtube && pathname === '/watch' ? searchParams.get('v')
    : youtube ? /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(pathname)?.[1] : undefined;
  if (!video || !/^[A-Za-z0-9_-]{11}$/.test(video)) throw new Error(erro);
  const inicio = segundos(searchParams.get('start') ?? searchParams.get('t') ?? new URLSearchParams(url.hash.slice(1)).get('t') ?? '0');
  const fim = searchParams.has('end') ? segundos(searchParams.get('end')!) : undefined;
  if (fim !== undefined && fim <= inicio) throw new Error('O fim deve ser posterior ao início.');
  return { video, inicio, fim };
}

export function enderecoDeFonte(valor: Json | undefined) {
  if (!ehTexto(valor)) return;
  try {
    const url = new URL(valor);
    if (url.protocol === 'https:' && url.hostname.includes('.') && !/^[\d.]+$/.test(url.hostname)
      && !url.username && !url.password && !url.port) return url.href;
  } catch { return; }
}

export function repeticoes(lista: Json[], chave: (valor: Json) => string | undefined) {
  const encontrados = new Map<string, number>();
  const repetidos = new Set<number>();
  lista.forEach((item, indice) => {
    const ref = chave(item);
    if (!ref) return;
    const anterior = encontrados.get(ref);
    if (anterior !== undefined) {
      repetidos.add(anterior);
      repetidos.add(indice);
    } else encontrados.set(ref, indice);
  });
  return repetidos;
}

export function chaveDaCaptura(item: Json) {
  const ref = objeto(item) && texto(item.imagem);
  if (!ref) return;
  if (!ehMidiaDeGuiaOficial(ref)) return ref;
  const { origin, pathname } = new URL(ref);
  return origin + (origin === 'https://shared.fastly.steamstatic.com'
    ? pathname.replace(/\.\d+x\d+(?=\.jpe?g$)/i, '') : pathname);
}

// Isola a galeria dos demais campos pendentes para consultar o publicador oficial.
export function diagnosticoDaGaleria(capturas: Json[], justificativa: Json | undefined) {
  const entrada = {
    id: 'galeria', titulo: 'Galeria', versao: '1.0.0', plataformas: ['Xbox'], semPerdiveis: true,
    estimativas: { dificuldade: { minimo: 1 }, tempo: { minimo: 1 } }, ficha: { formato: 1, resumo: 'Galeria' },
  };
  const resultado = validarPublicacaoDeGuia(entrada, { ficha: {
    descricao: 'Galeria', preparacao: { aviso: 'Galeria', blocos: [] },
    edicoes: [{ id: 'xbox', plataforma: 'xbox', rotulo: 'Xbox' }],
    expansoes: [], listas: [], conquistas: [],
    capitulos: [{
      id: 'galeria', titulo: 'Galeria', local: 'Galeria',
      passos: [{ titulo: 'Galeria', onde: 'Galeria', instrucoes: ['Galeria'], conferir: 'Galeria' }],
    }],
    capturas, justificativaDasCapturas: justificativa,
  } });
  if (!resultado.valido) return resultado.problema;
}
