import { dentro } from './cartografia.ts';
import { texto } from './editores.ts';
import { campos, jogo } from './exportar-roteiro.ts';
import { lerMarcadores, type BaseRaster, type RegistroMarcador } from './intercambio-marcadores.ts';
import { escreverIntercambio } from './intercambio-roteiro.ts';
import { type ObjetoJson } from './json.ts';
import { camposOficiais, type IndiceMarcadores } from './lote-marcadores.ts';
import { avancada, idMapa } from './mapas.ts';

export type LinhaExportacao = { registro: RegistroMarcador; pendente: boolean };

export function inventarioMarcadores(ctx: IndiceMarcadores, bases: Map<string, BaseRaster>) {
  const linhas: LinhaExportacao[] = [];
  for (const { ponto, regiao } of ctx.indice.pontos) {
    const id = idMapa(regiao);
    const base = bases.get(id);
    const pesquisa = ctx.pesquisas.get(idMapa(ponto));
    const registro: RegistroMarcador = { regiao: id, ponto: camposOficiais(ponto), estado: 'blocos', ...(pesquisa && { pesquisa }) };
    if (!avancada(regiao)) {
      if (!base || !dentro(base, ponto.x, ponto.y)) throw new Error('Confira a imagem e a posição de ' + idMapa(ponto) + '.');
      registro.estado = 'confirmado';
      registro.base = base;
      registro.posicao = { x: ponto.x as number, y: ponto.y as number };
    }
    linhas.push({ registro, pendente: false });
  }
  for (const r of ctx.pendentes.values()) {
    const registro = { ...r };
    delete registro.fora;
    linhas.push({ registro, pendente: true });
  }
  return linhas;
}

export function exportarMarcadores(ctx: IndiceMarcadores, linhas: LinhaExportacao[]) {
  const avisos: string[] = [];
  if (!linhas.length) throw new Error('Selecione pelo menos um marcador.');
  const ids = new Set<string>();
  const usadas = new Set<string>();
  const marcadores: ObjetoJson[] = [];
  for (const { registro } of linhas) {
    const { ponto, base, posicao, estado } = registro;
    const id = idMapa(ponto);
    if (ids.has(id)) avisos.push(id + ' · Versões confirmada e pendente. Escolha uma delas na reimportação.');
    ids.add(id);
    usadas.add(texto(ponto.camada));
    if (posicao && (posicao.x < 0 || posicao.y < 0 || base && !dentro(base, posicao.x, posicao.y))) {
      avisos.push(id + ' · Coordenadas inválidas omitidas. Posicione novamente.');
      const { posicao: _, ...semPosicao } = registro;
      marcadores.push({ ...semPosicao, estado: 'sem-posicao' });
    } else marcadores.push({ ...registro });
    if (estado === 'blocos') avisos.push(id + ' · Inventário de terreno em blocos, somente leitura.');
  }
  const camadas = ctx.indice.camadas.filter(c => usadas.has(idMapa(c))).map(c => campos(c, ['identificador', 'titulo', 'icone']));
  const conteudo = escreverIntercambio({ formato: 'marcadores', versao: 1, jogo: jogo(ctx.p), mapa: idMapa(ctx.indice.mapa), camadas, marcadores });
  lerMarcadores(conteudo);
  return { conteudo, avisos };
}
