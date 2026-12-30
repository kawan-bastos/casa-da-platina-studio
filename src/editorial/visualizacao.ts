import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehTexto, ehVideoDoGuia } from '../validacao-do-guia-online.ts';
import { arquivoDaImagem, formato, substituirReferencias, tamanho, type ImagemLocal } from './biblioteca.ts';
import { alterarCampos, chaves, erroEstimativa, fichaDe, ids, itens, objetoOuVazio } from './editores.ts';
import { escreverJson, type Json, type ObjetoJson } from './json.ts';
import { mapaDe, tamanhoRegiao } from './mapas.ts';
import { identificarGuia, type ProjetoDeGuia } from './projeto.ts';
import { enderecoDeFonte } from './referencias.ts';

const mib = 1024 * 1024;
const limitePorPng = 16;
const limiteDePngs = 64;

function catalogoEditorial(projeto: ProjetoDeGuia) {
  const catalogo = projeto.rascunho.catalogo ?? {};
  const resumo = objetoOuVazio(catalogo.ficha);
  const estimativas = objetoOuVazio(catalogo.estimativas);
  const completas = !erroEstimativa(estimativas.dificuldade, 10) && !erroEstimativa(estimativas.tempo, 10_000);
  return alterarCampos({}, {
    id: identificarGuia(projeto), titulo: catalogo.titulo, plataformas: ids(catalogo.plataformas),
    semPerdiveis: catalogo.semPerdiveis, estimativas: completas ? estimativas : undefined,
    ficha: alterarCampos({}, { imagem: resumo.imagem, arte: resumo.arte }),
  });
}

function textos(valor: Json) {
  const linhas = ids(valor);
  return linhas.length ? linhas : undefined;
}

function fichaEditorial(projeto: ProjetoDeGuia) {
  const ficha = fichaDe(projeto.rascunho);
  const preparacao = objetoOuVazio(ficha.preparacao);
  const blocos = (valor: Json) => itens(valor).map(b => alterarCampos(b, { paragrafos: textos(b.paragrafos) }));
  const edicoes = itens(ficha.edicoes).map(edicao => {
    const { appId } = objetoOuVazio(edicao.steam);
    const conquistas = Object.fromEntries(Object.entries(chaves(edicao)).filter(([, chave]) => ehTexto(chave)));
    const completo = typeof appId === 'number' && Number.isInteger(appId) && appId > 0 &&
      appId <= 0xffffffff && Object.keys(conquistas).length > 0;
    return alterarCampos(edicao, { steam: completo ? { appId, conquistas } : undefined });
  });
  const capitulos = itens(ficha.capitulos).map(c => ({
    ...c, passos: itens(c.passos).map(p => {
      const video = objetoOuVazio(p.video);
      const completo = ehVideoDoGuia({ ...video, inicio: video.inicio ?? 0, titulo: 'Vídeo', canal: 'Canal' });
      return alterarCampos(p, {
        instrucoes: textos(p.instrucoes),
        foto: ehTexto(objetoOuVazio(p.foto).imagem) ? p.foto : undefined,
        video: completo ? video : undefined,
      });
    }),
  }));
  return alterarCampos(ficha, {
    sobrePlatina: textos(ficha.sobrePlatina), creditosDeMidia: textos(ficha.creditosDeMidia),
    preparacao: { ...preparacao, blocos: blocos(preparacao.blocos), plano: blocos(preparacao.plano) },
    edicoes, capitulos,
    capturas: itens(ficha.capturas).filter(c => ehTexto(c.imagem)),
    fontes: itens(ficha.fontes).filter(f => ehTexto(f.titulo) && enderecoDeFonte(f.endereco)),
  });
}

function mapaEditorial(projeto: ProjetoDeGuia) {
  const mapa = mapaDe(projeto);
  const regioes = itens(mapa.regioes);
  if (!itens(mapa.camadas).length || !regioes.length ||
    regioes.some(r => !tamanhoRegiao(r) || !Array.isArray(r.marcadores) || (!r.terreno && !ehTexto(r.imagem)))) return;
  return {
    ...mapa, regioes: regioes.map(r => ({
      ...r, marcadores: itens(r.marcadores).map(p => ({
        ...p, titulo: ehTexto(p.titulo) ? p.titulo : 'Marcador em elaboração',
        texto: ehTexto(p.texto) ? p.texto : 'Descrição em elaboração.',
      })),
    })),
  };
}

async function png(local: ImagemLocal, pixelsRestantes: number) {
  const bitmap = await createImageBitmap(arquivoDaImagem(local)).catch(() => {
    throw new Error('Não foi possível decodificar ' + local.nome + '.');
  });
  const { width, height } = bitmap;
  const pixels = width * height;
  try {
    if (width > 8192 || height > 8192 || pixels > pixelsRestantes) {
      throw new Error(local.nome + ' excede o limite de 8.192 pixels por lado ou 32 milhões de pixels no conjunto.');
    }
    if (formato(local.nome) === 'png') return { dados: local.dados, pixels };
    const tela = document.createElement('canvas');
    tela.width = width;
    tela.height = height;
    const contexto = tela.getContext('2d');
    if (!contexto) throw new Error('Não foi possível preparar ' + local.nome + ' em PNG.');
    contexto.drawImage(bitmap, 0, 0);
    const dados = tela.toDataURL('image/png').split(',')[1];
    if (!dados) throw new Error('Não foi possível converter ' + local.nome + ' em PNG.');
    return { dados, pixels };
  } finally {
    bitmap.close();
  }
}

export async function prepararVisualizacao(projeto: ProjetoDeGuia) {
  const mapa = mapaEditorial(projeto);
  const locais = new Map<string, ImagemLocal>();
  for (const item of projeto.biblioteca ?? []) {
    if ('dados' in item) locais.set(item.referencia, item);
  }
  const usadas = new Set<ImagemLocal>();
  const dados = substituirReferencias({
    catalogo: catalogoEditorial(projeto), guia: { ficha: fichaEditorial(projeto) }, mapa: mapa && { mapa },
  }, (ref, caminho) => {
    if (caminho.endsWith('/video') || ehMidiaDeGuiaOficial(ref) || !ref) return ref;
    const local = locais.get(ref);
    if (!local) throw new Error('Imagem indisponível ou endereço inválido em ' + caminho + '.');
    usadas.add(local);
    return 'local:' + local.referencia.slice(7);
  });
  if (usadas.size > 256) throw new Error('A visualização aceita até 256 imagens locais.');
  const midias: ObjetoJson = {};
  let pixelsRestantes = 32_000_000;
  let bytes = 0;
  for (const local of usadas) {
    const imagem = await png(local, pixelsRestantes);
    pixelsRestantes -= imagem.pixels;
    const peso = tamanho(imagem.dados);
    if (peso > limitePorPng * mib) {
      throw new Error(local.nome + ' excede o limite de ' + limitePorPng + ' MiB por PNG na visualização editorial.');
    }
    bytes += peso;
    if (bytes > limiteDePngs * mib) {
      throw new Error('O conjunto de PNGs da visualização editorial excede ' + limiteDePngs + ' MiB.');
    }
    midias[local.referencia.slice(7)] = imagem.dados;
  }
  const pedido = alterarCampos({ versao: 1, ficha: fichaDe(dados), midias }, {
    catalogo: dados.catalogo, mapa: dados.mapa?.mapa,
  });
  return { pedido: escreverJson(pedido), mapaPendente: !!projeto.rascunho.mapa && !mapa };
}
