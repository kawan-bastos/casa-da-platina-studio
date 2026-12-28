import assert from 'node:assert/strict';
import test from 'node:test';
import { criarProjeto, abrirProjeto, serializarProjeto } from '../src/editorial/projeto.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';
import {
  alterarGeral, aplica, dependencias, duplicarConquista, verificarChaves, erroEstimativa, fichaDe,
  guardarRegistro, listarConquistas, moverConquista, origem, registros, removerRegistro, sugerirId,
} from '../src/editorial/editores.ts';

const novo = () => criarProjeto('teste', 'Jogo');
const criar = (p, tipo, campos) => guardarRegistro(p, tipo, undefined, campos);
const ler = (p, tipo, id) => registros(p.rascunho, tipo).find(r => r.id === id);
const editar = (p, tipo, id, campos) => guardarRegistro(p, tipo, ler(p, tipo, id), campos);
const ps = n => ({ id: 'ps-' + n, plataforma: 'playstation', rotulo: 'PS' + n });
const steam = { id: 'pc', plataforma: 'steam', rotulo: 'PC', steam: { appId: 123, conquistas: { alvo: 'Key_AbC' } } };
const meta = { id: 'alvo', titulo: 'Objetivo', descricao: 'Jogue', capitulo: 'inicio', futuro: { dados: [null, 1] } };

function base() {
  let p = alterarGeral(novo(), 'ficha', {
    capitulos: [{ id: 'inicio', titulo: 'Início', passos: [{ id: 'p' }] }, { id: 'fim', passos: [{ id: 'q' }] }],
    listas: [{ id: 'lista', edicoes: ['ps-4'] }],
  });
  p = criar(p, 'edicoes', ps(4));
  p = criar(p, 'edicoes', ps(5));
  p = criar(p, 'edicoes', steam);
  return criar(p, 'conquistas', meta);
}

test('metadados alteram apenas os caminhos escolhidos e preservam imagens, envelope e identidade', () => {
  const p = novo();
  p.rascunho.guia = { ...p.rascunho.guia, id: 'teste', versao: '1.0.0', versao_esquema: 2 };
  p.rascunho.catalogo.ficha = { formato: 1, imagem: 'capa', arte: 'arte', futuro: { n: null } };
  p.original = p.rascunho;
  const a = alterarGeral(p, 'catalogo', { titulo: 'Novo título', versao: '1.0.1', semPerdiveis: false });
  const b = alterarGeral(a, 'resumo', { destaque: true, resumo: 'Resumo' });
  assert.equal(b.rascunho.guia.versao, '1.0.1');
  assert.deepEqual(b.rascunho.catalogo.ficha, { ...p.original.catalogo.ficha, destaque: true, resumo: 'Resumo' });
  assert.equal(b.rascunho.catalogo.id, 'teste');
  assert.equal(b.original.guia.versao, '1.0.0');
  assert.throws(() => alterarGeral(b, 'catalogo', { id: 'novo' }));
});

test('estimativas respeitam os limites, a ordem e o máximo opcional', () => {
  for (const limite of [10, 10000]) {
    assert.equal(erroEstimativa({ minimo: 0.5, maximo: limite }, limite), undefined);
    assert.equal(erroEstimativa({ minimo: limite }, limite), undefined);
    for (const valor of [{}, { minimo: 0 }, { minimo: -1 }, { minimo: limite + 1 }, { minimo: 1, maximo: limite + 1 }, { minimo: 4, maximo: 2 }]) {
      assert.ok(erroEstimativa(valor, limite));
    }
  }
});

test('PS4 e PS5 compartilham a família, preservando a grafia e a ordem das demais', () => {
  const p = base();
  assert.deepEqual(p.rascunho.catalogo.plataformas, ['PlayStation', 'Steam']);
  const a = criar(p, 'edicoes', { id: 'xbox', plataforma: 'xbox', rotulo: 'Xbox' });
  const b = removerRegistro(a, 'edicoes', ler(a, 'edicoes', 'ps-5'));
  assert.deepEqual(b.rascunho.catalogo.plataformas, ['PlayStation', 'Steam', 'Xbox']);
  assert.equal(aplica(meta, ps(4)), true);
  assert.equal(aplica({ ...meta, edicoes: ['ps-4'] }, ps(5)), false);
  assert.throws(() => removerRegistro(b, 'edicoes', ler(b, 'edicoes', 'ps-4')), /Checklist/);
});

test('edições importadas conservam plataforma, ID, AppID, chaves e cobertura', () => {
  const p = base();
  p.original = p.rascunho;
  assert.throws(() => editar(p, 'edicoes', 'pc', { id: 'outro' }));
  assert.throws(() => editar(p, 'edicoes', 'ps-5', { plataforma: 'xbox' }));
  assert.throws(() => removerRegistro(p, 'edicoes', ler(p, 'edicoes', 'ps-5')));
  assert.throws(() => editar(p, 'edicoes', 'pc', { steam: { ...steam.steam, appId: 456 } }));
  assert.throws(() => editar(p, 'edicoes', 'pc', { steam: { ...steam.steam, conquistas: { alvo: 'key_abc' } } }));
  assert.throws(() => editar(p, 'conquistas', 'alvo', { edicoes: ['pc'] }));
  const a = editar(p, 'edicoes', 'pc', { rotulo: 'Steam PC' });
  assert.equal(origem(a, 'edicoes', ler(a, 'edicoes', 'pc')), 'Modificado');
  assert.deepEqual(ler(a, 'edicoes', 'pc').steam, steam.steam);
});

test('expansões têm títulos e IDs exclusivos e a remoção exige desvinculação explícita', () => {
  const p = criar(base(), 'expansoes', { id: 'dlc', titulo: 'Extra' });
  assert.throws(() => criar(p, 'expansoes', { id: 'dlc', titulo: 'Extra 2' }));
  assert.throws(() => criar(p, 'expansoes', { id: 'dlc-2', titulo: 'Extra' }));
  const a = editar(p, 'expansoes', 'dlc', { titulo: 'Novo extra' });
  const b = editar(a, 'conquistas', 'alvo', { expansao: 'dlc' });
  assert.throws(() => removerRegistro(b, 'expansoes', ler(b, 'expansoes', 'dlc')), /Objetivo/);
  const c = editar(b, 'conquistas', 'alvo', { expansao: undefined });
  assert.deepEqual(removerRegistro(c, 'expansoes', ler(c, 'expansoes', 'dlc')).rascunho.guia.ficha.conquistas, [meta]);
});

test('IDs compatíveis, duplicação sem chave Steam, campos futuros e ordem explícita', () => {
  const p = base();
  assert.equal(sugerirId('Álvo', [meta]), 'alvo-2');
  assert.equal(sugerirId('a'.repeat(101), [{ id: 'a'.repeat(100) }]).length, 100);
  assert.throws(() => criar(p, 'conquistas', meta), /já usado/);
  assert.throws(() => criar(p, 'conquistas', { id: 'A B' }));
  const a = duplicarConquista(p, ler(p, 'conquistas', 'alvo'));
  const copia = ler(a, 'conquistas', 'objetivo-copia');
  assert.deepEqual(copia.futuro, meta.futuro);
  assert.equal(verificarChaves(ler(a, 'edicoes', 'pc'))(copia.id), 'Sem correspondência');
  assert.deepEqual(ler(a, 'edicoes', 'pc').steam, steam.steam);
  const b = moverConquista(a, copia, -1);
  assert.deepEqual(b.rascunho.guia.ficha.conquistas, [copia, meta]);
  assert.throws(() => removerRegistro(a, 'conquistas', ler(a, 'conquistas', 'alvo')), /Steam/);
});

test('pesquisa e filtros por escopo, estado e troféu preservam a ordem persistida', () => {
  const p = criar(base(), 'conquistas', { ...meta, titulo: 'Árvore', id: 'segundo', oculta: true, grau: 'Ouro', edicoes: ['ps-5'], expansao: 'dlc' });
  const f = fichaDe(p.rascunho);
  const filtrar = filtros => listarConquistas(f, filtros).map(l => l.meta.id);
  assert.deepEqual(filtrar({ busca: 'arvore', grau: 'Ouro', plataforma: 'playstation', edicao: 'ps-5', estado: 'ocultas', expansao: 'dlc' }), ['segundo']);
  assert.deepEqual(filtrar({ busca: 'ALVO', expansao: '*', plataforma: 'steam' }), ['alvo']);
  assert.deepEqual(filtrar({ estado: 'incompletas' }), ['segundo']);
  assert.deepEqual(filtrar({ ordem: 'titulo' }), ['segundo', 'alvo']);
  assert.deepEqual(filtrar({}), ['alvo', 'segundo']);
  assert.deepEqual(filtrar({ estado: 'steam' }), []);
});

test('vínculos inválidos, passos de outro capítulo, Gamerscore e chaves repetidas', () => {
  const p = base();
  const problema = campos => listarConquistas(fichaDe(editar(p, 'conquistas', 'alvo', campos).rascunho), {})[0].problema;
  assert.throws(() => problema({ passos: ['q'] }), /passos/);
  assert.throws(() => problema({ listas: ['lista'] }), /listas/);
  assert.match(problema({ gamerscore: -1 }), /Gamerscore/);
  assert.equal(problema({ gamerscore: 10, grau: 'Prata', passos: ['p'] }), undefined);
  assert.match(verificarChaves({ steam: { conquistas: { a: 'Key', b: 'Key' } } })('a'), /repetida/);
  const a = editar(p, 'edicoes', 'ps-4', { platina: 'alvo' });
  assert.throws(() => editar(a, 'conquistas', 'alvo', { expansao: 'dlc' }), /platina/);
  assert.ok(dependencias(a.rascunho, 'conquistas', 'alvo').includes('Platina · PS4'));
});

test('sessão grava edição e catálogo juntos, desfaz, refaz e recupera um rascunho antigo', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const anterior = abrirProjeto(serializarProjeto(novo()));
  const copias = [];
  const sessao = new SessaoDeProjeto('teste', anterior, null, false, {
    gravarRecuperacao: async ({ texto }) => copias.push(abrirProjeto(texto)),
    gravarProjeto: async () => null,
  });
  sessao.alterar(criar(anterior, 'edicoes', ps(4)));
  t.mock.timers.tick(1500);
  await sessao.esperarGravacoes();
  assert.equal(copias.length, 1);
  assert.deepEqual(copias[0].rascunho.catalogo.plataformas, ['PlayStation']);
  assert.deepEqual(copias[0].rascunho.guia.ficha.edicoes, [ps(4)]);
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, anterior);
  sessao.refazer();
  assert.deepEqual(sessao.ler().projeto, copias[0]);
  sessao.alterar(criar(sessao.ler().projeto, 'conquistas', { id: 'meta', titulo: 'Meta' }));
  t.mock.timers.tick(1500);
  await sessao.esperarGravacoes();
  assert.equal(diagnosticarProjeto(copias[1]).estado, 'rascunho');
  assert.equal(copias[1].rascunho.catalogo.versao, '1.0.0');
  assert.equal(sessao.semProtecao, false);
});

test('centenas de conquistas mantêm cobertura Steam e pesquisa por título e ID', () => {
  const conquistas = Array.from({ length: 500 }, (_, i) => ({ ...meta, id: 'meta-' + i, titulo: 'Missão ' + i }));
  const chaves = Object.fromEntries(conquistas.slice(1).map((m, i) => [m.id, 'Case_' + i]));
  const ficha = { ...fichaDe(base().rascunho), conquistas, edicoes: [{ ...steam, steam: { appId: 123, conquistas: chaves } }] };
  assert.equal(listarConquistas(ficha, { estado: 'steam' })[0].meta.id, 'meta-0');
  assert.equal(listarConquistas(ficha, { busca: 'missao 198' })[0].meta.id, 'meta-198');
  assert.equal(listarConquistas(ficha, { busca: 'meta-499' })[0].meta.titulo, 'Missão 499');
  assert.equal(listarConquistas(ficha, { estado: 'incompletas' }).length, 0);
});

test('a busca valida passos no capítulo de origem e refaz o índice depois de uma edição', () => {
  const ficha = fichaDe(base().rascunho);
  const conquistas = [
    { ...meta, passos: ['p'] },
    { ...meta, id: 'outra', capitulo: 'fim', passos: ['p'] },
    { ...meta, id: 'repetida', passos: ['p', 'p'] },
  ];
  const incompletas = dados => listarConquistas(dados, { estado: 'incompletas' }).map(l => l.meta.id);
  assert.deepEqual(incompletas({ ...ficha, conquistas }), ['outra', 'repetida']);
  const capitulos = [ficha.capitulos[0], { ...ficha.capitulos[1], passos: [{ id: 'p' }] }];
  assert.deepEqual(incompletas({ ...ficha, conquistas, capitulos }), ['repetida']);
});
