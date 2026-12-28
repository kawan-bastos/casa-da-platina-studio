import test from 'node:test';
import assert from 'node:assert/strict';
import { farol, png } from './farol.mjs';
import { amostraVisivel, aproximar, dimensoes, dentro, enquadrar, posicionar, projetar } from '../src/editorial/cartografia.ts';
import { criarMapa, definirImagem, editarEstrutura, guardarPonto, indexarMapa, mapaDe, novoPonto, ordenarMapa } from '../src/editorial/mapas.ts';
import { alterarRevisaoDoMapa } from '../src/editorial/editores.ts';
import { incluirImagem, prepararImagem } from '../src/editorial/biblioteca.ts';
import { abrirProjeto, serializarProjeto } from '../src/editorial/projeto.ts';
import { prepararContribuicao } from '../src/editorial/publicacao.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { projetarPrevia, iniciar, revelar } from '../src/editorial/previa.ts';

const imagem = 'https://kawan-bastos.github.io/casa-da-platina/midias/farol-da-serra/serra.webp';
const tamanho = { largura: 2400, altura: 1200 };

function raster() {
  let p = criarMapa(farol());
  p = editarEstrutura(p, 'camadas', undefined, { titulo: 'Objetivos' });
  p = editarEstrutura(p, 'regioes', undefined, { titulo: 'Serra' });
  p = definirImagem(p, mapaDe(p).regioes[0], imagem, tamanho);
  return { ...p, urlsConfirmadas: [...p.urlsConfirmadas, imagem] };
}

function ponto(x = 100.25, y = 1200) {
  return { ...novoPonto('objetivos', { x, y }), titulo: 'Lente', texto: 'Abra a gaveta.',
    conquistas: ['luz'], itens: ['lente'], capitulo: 'casa', passo: 'lente',
    passosRelacionados: [{ capitulo: 'casa', passo: 'lente' }],
    spoiler: { revelar_na_etapa: 'casa', texto: 'Encontre a lente.' } };
}

test('mapa opcional, fonte e anúncio no catálogo são criados juntos', () => {
  const p = farol();
  const novo = criarMapa(p);
  assert.equal(p.rascunho.mapa, undefined);
  assert.equal(novo.rascunho.guia, p.rascunho.guia);
  assert.deepEqual(novo.rascunho.catalogo.mapa, { formato: 2, versao: '1.0.0' });
  assert.equal(mapaDe(novo).identificador, p.rascunho.catalogo.id);
  assert.throws(() => criarMapa(novo));
  assert.notEqual(diagnosticarProjeto(novo).estado, 'publicavel');
  assert.deepEqual(abrirProjeto(serializarProjeto(novo)), novo);
});

test('enquadramento, margens, zoom ancorado e translação preservam a posição fracionária', () => {
  const painel = { largura: 900, altura: 700 };
  const camera = enquadrar(painel, tamanho);
  assert.deepEqual(camera, { x: 0, y: 125, escala: 0.375 });
  assert.equal(posicionar(camera, tamanho, { x: 450, y: 124 }), undefined);
  assert.deepEqual(posicionar(camera, tamanho, { x: 900, y: 575 }), { x: 2400, y: 1200 });
  const ponto = { x: 123.75, y: 800.5 };
  const ancora = projetar(camera, ponto);
  const zoom = aproximar(camera, ancora, camera.escala * 3);
  assert.deepEqual(projetar(zoom, ponto), ancora);
  const deslocada = { ...zoom, x: zoom.x + 27, y: zoom.y - 13 };
  assert.deepEqual(posicionar(deslocada, tamanho, projetar(deslocada, ponto)), ponto);
  assert.deepEqual(projetar(enquadrar(painel, tamanho, 2, ponto), ponto), { x: 450, y: 350 });
  assert.equal(dimensoes(1.5, 1200), undefined);
  assert.equal(dentro(tamanho, NaN, 20), false);
  assert.equal(dentro(tamanho, -1, 0), false);
});

test('identidade global, duplicação sem vínculos, destinos e exclusões protegidas', () => {
  let p = raster();
  p = guardarPonto(p, mapaDe(p).regioes[0], undefined, ponto());
  p = editarEstrutura(p, 'regioes', undefined, { titulo: 'Costa' });
  p = definirImagem(p, mapaDe(p).regioes[1], imagem, tamanho);
  const primeiro = mapaDe(p).regioes[0].marcadores[0];
  const copia = novoPonto('objetivos', { x: 0, y: 0 }, primeiro);
  assert.deepEqual(copia.itens, []);
  assert.deepEqual(copia.conquistas, []);
  assert.equal(copia.capitulo, undefined);
  assert.equal(copia.spoiler, null);
  p = guardarPonto(p, mapaDe(p).regioes[1], undefined, { ...copia, titulo: 'Lente', destinosNoMapa: ['lente'] });
  const [serra, costa] = mapaDe(p).regioes;
  assert.equal(costa.marcadores[0].identificador, 'lente-2');
  assert.throws(() => guardarPonto(p, serra, primeiro));
  assert.throws(() => editarEstrutura(p, 'camadas', mapaDe(p).camadas[0]));
  assert.throws(() => editarEstrutura(p, 'regioes', costa));
  p = guardarPonto(p, costa, costa.marcadores[0]);
  p = editarEstrutura(p, 'regioes', mapaDe(p).regioes[1]);
  assert.equal(mapaDe(p).regioes.length, 1);
});

test('substituição explícita conserva as coordenadas e expõe pontos fora da imagem', () => {
  let p = raster();
  p = guardarPonto(p, mapaDe(p).regioes[0], undefined, ponto());
  const r = mapaDe(p).regioes[0];
  const menor = { largura: 10, altura: 10 };
  assert.throws(() => definirImagem(p, r, imagem, menor));
  const alterado = definirImagem(p, r, imagem, menor, true);
  assert.equal(mapaDe(alterado).regioes[0].marcadores[0].y, 1200);
  assert.equal(diagnosticarProjeto(alterado).estrutural.caminho, '/mapa/regioes/0/marcadores/0');
  assert.throws(() => definirImagem({ ...p, original: p.rascunho }, r, imagem, menor, true));
});

test('uma confirmação de posição corresponde a uma entrada de histórico e exige revisão somente do mapa', () => {
  let p = raster();
  p = guardarPonto(p, mapaDe(p).regioes[0], undefined, ponto());
  p = { ...p, original: p.rascunho };
  const r = mapaDe(p).regioes[0];
  const anterior = r.marcadores[0];
  const sessao = new SessaoDeProjeto('mapa', p, null, false);
  const provisoria = { ...anterior, x: 500 };
  assert.equal(sessao.ler().projeto, p);
  const movido = guardarPonto(p, r, anterior, provisoria);
  sessao.alterar(movido);
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, p);
  assert.equal(sessao.podeDesfazer, false);
  sessao.refazer();
  assert.equal(sessao.ler().projeto, movido);
  assert.equal(diagnosticarProjeto(movido).publicacao.caminho, '/catalogo/mapa/versao');
  const revisado = alterarRevisaoDoMapa(movido, '1.0.1');
  const pacote = prepararContribuicao(revisado);
  assert.equal(JSON.parse(pacote.catalogo).versao, '1.0.0');
  assert.equal(JSON.parse(pacote.mapa).mapa.regioes[0].marcadores[0].x, 500);
  assert.equal(p.original.mapa.mapa.regioes[0].marcadores[0].x, 100.25);
});

test('imagem local permanece na biblioteca, entra no inventário após preparação e sai do JSON', () => {
  const { projeto, local } = incluirImagem(raster(), png);
  const p = definirImagem(projeto, mapaDe(projeto).regioes[0], local.referencia, { largura: 1, altura: 1 });
  assert.throws(() => prepararContribuicao(p));
  const pacote = prepararContribuicao(prepararImagem(p, local));
  assert.equal(pacote.midias[0].dados, png.dados);
  assert.ok(!pacote.mapa.includes(png.dados));
  assert.match(JSON.parse(pacote.mapa).mapa.regioes[0].imagem, /^https:/);
});

test('mapa misto protege terreno, pontos e dados futuros durante edição raster', () => {
  let p = raster();
  const blocos = { identificador: 'atlas', titulo: 'Atlas', imagem: '', largura: 200, altura: 100,
    terreno: { fonte: 'subterraneo', limites: { sul: -100, norte: 0, oeste: 0, leste: 200 }, zoomMinimo: 0, zoomMaximo: 4 },
    marcadores: [{ ...ponto(1, 1), identificador: 'lente', futuro: [null, 4] }] };
  const mapa = { ...mapaDe(p), regioes: [blocos, ...mapaDe(p).regioes] };
  p = { ...p, rascunho: { ...p.rascunho, mapa: { mapa } } };
  assert.throws(() => guardarPonto(p, blocos, undefined, ponto()));
  assert.throws(() => editarEstrutura(p, 'regioes', blocos, { titulo: 'Outro' }));
  p = guardarPonto(p, mapa.regioes[1], undefined, ponto());
  p = ordenarMapa(p, 'regioes', blocos, 1);
  assert.equal(mapaDe(p).regioes[0].marcadores[0].identificador, 'lente-2');
  assert.deepEqual(mapaDe(p).regioes[1], blocos);
  assert.deepEqual(JSON.parse(prepararContribuicao(p).mapa).mapa.regioes[1], blocos);
});

test('referências, spoilers, pesquisa e acesso além da amostra visual', () => {
  const p = raster();
  const regiao = mapaDe(p).regioes[0];
  const marcadores = Array.from({ length: 1001 }, (_, i) => ({ ...ponto(i, 1), identificador: 'ponto-' + i }));
  const novo = editarEstrutura(p, 'regioes', regiao, { marcadores });
  const indice = indexarMapa(novo);
  const alvo = indice.porPonto.get('ponto-1000');
  assert.equal(alvo, marcadores[1000]);
  const busca = indice.analisar(indice.regioes[0], alvo);
  assert.match(busca.termos, /Lente da gaveta/);
  assert.match(busca.termos, /Casa da guarda/);
  assert.deepEqual(busca.problemas, []);
  assert.ok(indice.analisar(regiao, { ...alvo, conquistas: ['ausente'] }).problemas.length);
  const previa = projetarPrevia(novo.rascunho);
  assert.equal(previa.porPonto.get('ponto-1000'), alvo);
  assert.equal(amostraVisivel(marcadores, 150, alvo).at(-1), alvo);
  assert.equal(amostraVisivel(marcadores.slice(0, 10), 150, alvo).at(-1), alvo);
  assert.equal(amostraVisivel(marcadores, 500, marcadores[0]).length, 500);
  assert.equal(revelar(previa, { ...iniciar(), spoilers: 'sem_spoilers' }, 'casa'), false);
  assert.equal(revelar(previa, { ...iniciar(), spoilers: 'completo' }, 'casa'), true);
});
