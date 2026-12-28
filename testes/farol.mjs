import { criarProjeto } from '../src/editorial/projeto.ts';

export const png = {
  nome: 'Capa.png',
  dados: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
};

export function farol() {
  const p = criarProjeto('farol-da-serra', 'Farol da Serra');
  const capturas = Array.from({ length: 7 }, (_, i) => ({
    imagem: 'https://kawan-bastos.github.io/casa-da-platina/midias/farol-da-serra/cena-' + i + '.webp',
    descricao: 'Cena ' + i,
  }));
  const catalogo = {
    ...p.rascunho.catalogo, plataformas: ['Xbox'], semPerdiveis: false,
    estimativas: { dificuldade: { minimo: 2 }, tempo: { minimo: 3 } },
    ficha: { formato: 1, resumo: 'Acenda o farol da serra.' },
  };
  const ficha = {
    descricao: 'Atravesse a serra e recolha a lente.', capturas,
    edicoes: [{ id: 'xbox', plataforma: 'xbox', rotulo: 'Xbox' }], expansoes: [],
    preparacao: { aviso: 'Retire a lente antes de fechar a porta.', blocos: [] },
    capitulos: [{ id: 'casa', titulo: 'Casa da guarda', local: 'Serra', listas: ['objetos'],
      passos: [{ id: 'lente', titulo: 'Recolha a lente', onde: 'Casa', instrucoes: ['Abra a gaveta.'],
        conferir: 'A lente aparece no inventário.', itens: ['lente'] }] }],
    conquistas: [{ id: 'luz', titulo: 'Luz', descricao: 'Encontre a lente.', capitulo: 'casa', passos: ['lente'], listas: ['objetos'] }],
    listas: [{ id: 'objetos', titulo: 'Objetos', colecionaveis: true, itens: [{ id: 'lente', texto: 'Lente da gaveta' }] }],
    fontes: [{ titulo: 'Manual', endereco: 'https://example.org/manual' }],
    creditosDeMidia: ['Capturas realizadas pelo autor.'],
    futuro: { nulo: null, ordem: [3, 1, 2] },
  };
  return { ...p, rascunho: { catalogo, guia: { ficha } }, urlsConfirmadas: capturas.map(c => c.imagem) };
}
