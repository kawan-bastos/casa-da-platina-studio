import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { camposFonte, conferirObjeto, conferirTamanho, lista, listaDeIds } from './intercambio-roteiro.ts';
import { lerSemRepeticoes, type ObjetoJson } from './json.ts';
import { enderecoDeFonte } from './referencias.ts';

export const camposLista = ['titulo', 'colecionaveis', 'edicoes'];
export const destinos = {
  conquistas: ['id', 'listas'],
  capitulos: ['id', 'listas'],
  passos: ['capitulo', 'id', 'itens'],
  marcadores: ['regiao', 'identificador', 'itens'],
};
export type Destino = keyof typeof destinos;
export type Vinculo = { tipo: Destino; dados: ObjetoJson };
export type LoteChecklist = {
  jogo: ObjetoJson;
  listas: ObjetoJson[];
  vinculos: Vinculo[];
  fontes: ObjetoJson[];
};

export function lerChecklist(conteudo: string): LoteChecklist {
  conferirTamanho(conteudo);
  const raiz = conferirObjeto(lerSemRepeticoes(conteudo),
    ['formato', 'versao', 'jogo', 'listas', ...Object.keys(destinos), 'fontes'], 'Arquivo');
  if (raiz.formato !== 'checklist' || raiz.versao !== 1) throw new Error('Use o formato checklist, versão 1.');
  const jogo = conferirObjeto(raiz.jogo, ['id', 'titulo'], 'Jogo');
  if (!ehIdentificador(jogo.id) || jogo.titulo !== undefined && !ehTexto(jogo.titulo)) {
    throw new Error('Informe o ID do jogo e, se disponível, seu título.');
  }
  const listas = lista(raiz.listas, ['id', ...camposLista, 'itens'], 'Lista');
  if (!listas.length) throw new Error('Inclua pelo menos uma lista.');
  for (const [i, l] of listas.entries()) {
    const caminho = 'Lista ' + (i + 1);
    if (!ehIdentificador(l.id)) throw new Error(caminho + ' · ID ausente ou inválido.');
    if (l.titulo !== undefined && !ehTexto(l.titulo)) throw new Error(caminho + ' · Título vazio.');
    if (l.colecionaveis !== undefined && typeof l.colecionaveis !== 'boolean') {
      throw new Error(caminho + ' · Use true ou false em colecionaveis.');
    }
    if (l.edicoes !== undefined && l.edicoes !== 'todas' && !listaDeIds(l.edicoes)) {
      throw new Error(caminho + ' · Informe edições distintas ou use "todas".');
    }
    const itens = lista(l.itens, ['id', 'texto'], caminho + ' · Item');
    if (l.itens !== undefined && !itens.length) throw new Error(caminho + ' · Omita itens ou inclua ao menos um.');
    for (const [j, item] of itens.entries()) {
      if (!ehIdentificador(item.id) || !ehTexto(item.texto)) {
        throw new Error(caminho + ' · Item ' + (j + 1) + ' · Informe ID válido e texto.');
      }
    }
  }
  const vinculos: Vinculo[] = [];
  for (const tipo of Object.keys(destinos) as Destino[]) {
    const campos = destinos[tipo];
    for (const dados of lista(raiz[tipo], campos, tipo)) {
      const campo = campos.at(-1)!;
      if (!campos.slice(0, -1).every(c => ehIdentificador(dados[c])) || !listaDeIds(dados[campo])) {
        throw new Error(tipo + ' · Informe os IDs de destino e referências distintas em ' + campo + '.');
      }
      vinculos.push({ tipo, dados });
    }
  }
  const fontes = lista(raiz.fontes, camposFonte, 'Fonte');
  for (const [i, f] of fontes.entries()) {
    if (!ehTexto(f.titulo) || !enderecoDeFonte(f.endereco) || f.provedor !== undefined && !ehTexto(f.provedor)) {
      throw new Error('Fonte ' + (i + 1) + ' · Informe título, endereço HTTPS válido e provedor opcional.');
    }
  }
  return { jogo, listas, vinculos, fontes };
}
