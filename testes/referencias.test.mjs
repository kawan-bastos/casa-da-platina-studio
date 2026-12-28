import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { abrirProjeto, importarGuia, revisaoDoContrato, serializarProjeto } from '../src/editorial/projeto.ts';
import { adicionarCatalogo, adicionarMapa, lerCatalogoImportado, prepararExportacao } from '../src/editorial/intercambio.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';
import { prepararContribuicao } from '../src/editorial/publicacao.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { indexarMidias } from '../src/editorial/biblioteca.ts';
import { contexto, projetarPrevia } from '../src/editorial/previa.ts';
import { criarLista, indexarChecklist, removerChecklist, transferirItem } from '../src/editorial/checklist.ts';

test('a prévia lê os passos antigos de A Short Hike e as regiões do atlas de Elden Ring', () => {
  const curto = preparar('a-short-hike').projeto;
  const ilha = projetarPrevia(curto.rascunho);
  assert.equal([...ilha.passos.values()].flat().filter(p => p.id === undefined).length, 16);
  assert.deepEqual(ilha.validas.map(e => e.plataforma), ['steam', 'xbox', 'playstation']);
  assert.equal(ilha.temMapa, false);
  const anel = adicionarMapa(preparar('elden-ring').projeto, lerConteudo('mapa-elden-ring'), 'mapa-elden-ring.json');
  const anterior = serializarProjeto(anel);
  const atlas = projetarPrevia(anel.rascunho);
  assert.equal(atlas.temMapa, true);
  assert.ok(atlas.regioes.some(r => r.terreno && atlas.pontos.get(r).length));
  assert.ok(atlas.locais.size);
  const edicoes = atlas.validas.filter(e => e.plataforma === 'playstation');
  assert.equal(edicoes.length, 2);
  for (const edicao of edicoes) {
    const ctx = contexto(atlas, edicao);
    assert.equal(ctx.platina.id, edicao.platina);
    assert.ok(!ctx.base.includes(ctx.platina));
  }
  assert.equal(serializarProjeto(anel), anterior);
});

const checkout = process.env.CASA_DA_PLATINA_CHECKOUT ?? fileURLToPath(new URL('../../Casa-da-Platina', import.meta.url));
const lerArquivo = (caminho) => execFileSync('git', ['-C', checkout, 'show', `${revisaoDoContrato}:${caminho}`], {
  encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
});
const lerConteudo = (nome) => lerArquivo(`conteudo/${nome}.json`);

test('as fontes intactas e os envelopes publicados preservam listas e identidades após reabrir', () => {
  const catalogo = lerCatalogoImportado(lerConteudo('catalogo-dos-guias'));
  for (const id of ['a-short-hike', 'elden-ring']) {
    const entrada = catalogo.find(e => e.id === id);
    const guia = JSON.parse(lerConteudo('guia-' + id));
    const mapa = entrada.mapa && JSON.parse(lerConteudo('mapa-' + id));
    const pacote = { ...guia, versao_esquema: 2, id, versao: entrada.versao };
    let p = adicionarCatalogo(importarGuia(JSON.stringify(pacote), 'pacote.json'), entrada, 'catalogo.json');
    if (mapa) p = adicionarMapa(p, JSON.stringify({ ...mapa, versao_esquema: 2, id, versao: entrada.mapa.versao }), 'mapa.json');
    const aberto = abrirProjeto(serializarProjeto(p));
    const copias = prepararExportacao(aberto);
    assert.deepEqual(JSON.parse(copias.guia), pacote);
    const contribuicao = prepararContribuicao(aberto);
    assert.deepEqual(JSON.parse(contribuicao.guia), guia);
    assert.deepEqual(JSON.parse(contribuicao.catalogo), entrada);
    assert.deepEqual(contribuicao.mapa && JSON.parse(contribuicao.mapa), mapa);
    const { projeto, lista } = criarLista(aberto, 'Nova lista');
    const indice = indexarChecklist(projeto);
    for (const publicada of indice.listas.slice(0, -1)) {
      assert.throws(() => removerChecklist(projeto, publicada), /importada/);
      for (const item of publicada.itens) {
        assert.throws(() => transferirItem(projeto, publicada, item, lista), /importada/);
      }
    }
    if (mapa) {
      assert.ok(indice.listas.some(l => indice.referencias(l).some(ref => ref.tipo === 'Mapa')));
    } else {
      for (const nome of ['penas-do-inicio', 'penas-prateadas', 'peixes-do-diario']) {
        assert.ok(indice.publicadas.has(nome));
      }
    }
  }
});

test('as contribuições preservam as fontes oficiais e as revisões da base importada', () => {
  for (const id of ['a-short-hike', 'elden-ring']) {
    const { projeto, entrada, fonte } = preparar(id);
    const mapa = id === 'elden-ring' ? lerConteudo('mapa-elden-ring') : undefined;
    const completo = mapa ? adicionarMapa(projeto, mapa, 'mapa-elden-ring.json') : projeto;
    const reaberto = abrirProjeto(serializarProjeto(completo));
    const pacote = prepararContribuicao(reaberto);
    assert.deepEqual(JSON.parse(pacote.guia), fonte);
    assert.deepEqual(JSON.parse(pacote.catalogo), entrada);
    assert.deepEqual(pacote.mapa && JSON.parse(pacote.mapa), mapa && JSON.parse(mapa));
    assert.equal(diagnosticarProjeto(reaberto).alteracoes.length, 0);
    assert.deepEqual(pacote.midias, []);
    assert.deepEqual(reaberto.original, completo.original);
  }
});

test('a cópia do núcleo corresponde byte a byte aos blobs oficiais, com normalização LF do Git', () => {
  const arquivos = [
    'src/midias-dos-guias-oficiais.ts', 'src/validacao-do-guia-online.ts',
    ...['ancoras', 'catalogo', 'diagnosticos', 'ficha', 'mapa', 'publicacao', 'revisao'].map((item) => `src/contrato-dos-guias/${item}.ts`),
  ];
  for (const arquivo of arquivos) {
    const copia = readFileSync(new URL(`../${arquivo}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(copia, lerArquivo(arquivo), arquivo);
  }
});

function preparar(id) {
  const catalogoBruto = lerConteudo('catalogo-dos-guias');
  const entrada = lerCatalogoImportado(catalogoBruto).find((item) => item.id === id);
  const fonte = JSON.parse(lerConteudo(`guia-${id}`));
  // As alterações são feitas somente em cópias em memória, para verificar campos futuros.
  entrada.ficha.editorialFuturo = ['primeiro', null, 'terceiro'];
  fonte.ficha.propriedadeFutura = { campoVazio: [], campoNulo: null };
  fonte.ficha.capitulos[0].passos[0].campoFuturo = 'Preservar';
  const projeto = importarGuia(JSON.stringify(fonte), `guia-${id}.json`);
  return { entrada, fonte, projeto: adicionarCatalogo(projeto, entrada, 'catalogo-dos-guias.json') };
}

async function passarPelaSessao(t, projeto) {
  const pasta = await mkdtemp(join(tmpdir(), 'platina-referencia-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  const caminho = join(pasta, 'guia.platina-studio');
  const copia = join(pasta, 'recuperacao');
  const sessao = new SessaoDeProjeto('teste', projeto, null, false, {
    gravarRecuperacao: ({ texto }) => writeFile(copia, texto),
    gravarProjeto: async ({ texto }) => {
      await writeFile(caminho, texto);
      return { caminho, aviso: null };
    },
  });
  await sessao.salvar('manual');
  sessao.suspender(true);
  const gravado = await readFile(caminho, 'utf8');
  const recuperado = await readFile(copia, 'utf8');
  assert.equal(gravado, recuperado);
  assert.equal(gravado, serializarProjeto(projeto));
  return abrirProjeto(recuperado);
}

test('A Short Hike mantém os passos sem ID, a ordem do roteiro e as chaves Steam ao salvar e recuperar', async (t) => {
  const { entrada, fonte, projeto } = preparar('a-short-hike');
  const reaberto = await passarPelaSessao(t, projeto);
  const saida = prepararExportacao(reaberto);
  const ficha = JSON.parse(saida.guia);
  assert.deepEqual(ficha, fonte);
  assert.deepEqual(JSON.parse(saida.catalogo), entrada);
  assert.deepEqual(reaberto.original, reaberto.rascunho);
  assert.equal(ficha.ficha.capitulos.flatMap((capitulo) => capitulo.passos).filter((passo) => !Object.hasOwn(passo, 'id')).length, 16);
  assert.equal(ficha.ficha.edicoes[0].steam.conquistas['feather-finder'], 'TenFeathers');
  assert.equal(diagnosticarProjeto(reaberto).estado, 'publicavel');
});

test('Elden Ring mantém PS4 e PS5, Steam, vínculos e terreno em blocos ao salvar e recuperar', async (t) => {
  const { entrada, fonte, projeto } = preparar('elden-ring');
  assert.match(diagnosticarProjeto(projeto).pendencias[0], /mapa/);
  const mapa = JSON.parse(lerConteudo('mapa-elden-ring'));
  mapa.mapa.regioes[0].campoFuturo = { ausenteNaInterface: null };
  const completo = adicionarMapa(projeto, JSON.stringify(mapa), 'mapa-elden-ring.json');
  const reaberto = await passarPelaSessao(t, completo);
  const saida = prepararExportacao(reaberto);
  assert.deepEqual(JSON.parse(saida.guia), fonte);
  assert.deepEqual(JSON.parse(saida.catalogo), entrada);
  assert.deepEqual(JSON.parse(saida.mapa), mapa);
  assert.equal(reaberto.rascunho.guia.ficha.edicoes.length, 4);
  assert.deepEqual(reaberto.rascunho.guia.ficha.edicoes.slice(2).map(({ id }) => id), ['playstation-4', 'playstation-5']);
  assert.equal(reaberto.rascunho.mapa.mapa.regioes.filter(({ terreno }) => terreno).length, 4);
  assert.equal(diagnosticarProjeto(reaberto).estado, 'publicavel');
  const mapaAlterado = { ...mapa, mapa: { ...mapa.mapa, titulo: 'Nova versão do atlas' } };
  const alterado = { ...reaberto, rascunho: { ...reaberto.rascunho, mapa: mapaAlterado } };
  assert.equal(diagnosticarProjeto(alterado).publicacao.caminho, '/catalogo/mapa/versao');
});

test('mídias, fontes, créditos e conferências das fichas oficiais sobrevivem à reexportação', () => {
  for (const id of ['a-short-hike', 'elden-ring']) {
    const { projeto, fonte } = preparar(id);
    const reaberto = abrirProjeto(serializarProjeto(projeto));
    const indice = indexarMidias(reaberto);
    for (const captura of fonte.ficha.capturas) {
      assert.ok(indice.some(m => m.referencia === captura.imagem && m.importada && !m.invalida));
    }
    const ficha = JSON.parse(prepararExportacao(reaberto).guia).ficha;
    for (const campo of ['fontes', 'creditosDeMidia', 'validacao', 'capturas', 'capa', 'arte']) {
      assert.deepEqual(ficha[campo], fonte.ficha[campo]);
    }
    assert.equal(reaberto.biblioteca, undefined);
  }
});

test('as três fontes legadas reais são preservadas em leitura', () => {
  for (const nome of ['guia-the-witcher-3', 'guia-cuphead', 'roteiro-silent-hill-2']) {
    const fonte = lerConteudo(nome);
    const projeto = importarGuia(fonte, `${nome}.json`);
    assert.equal(projeto.formatoOrigem, 'guia legado');
    assert.deepEqual(JSON.parse(prepararExportacao(projeto).original), JSON.parse(fonte));
  }
});

test('edições pontuais preservam os demais campos, a referência e o mapa nos dois guias', async (t) => {
  const { alterarGeral, guardarRegistro, registros, origem } = await import('../src/editorial/editores.ts');
  for (const id of ['a-short-hike', 'elden-ring']) {
    const { projeto, entrada, fonte } = preparar(id);
    const mapa = id === 'elden-ring' ? lerConteudo('mapa-elden-ring') : undefined;
    const completo = mapa ? adicionarMapa(projeto, mapa, 'mapa-elden-ring.json') : projeto;
    const alvo = registros(completo.rascunho, 'conquistas')[0];
    const descricao = alvo.descricao + ' Confira o roteiro.';
    const editado = guardarRegistro(completo, 'conquistas', alvo, { descricao });
    assert.equal(diagnosticarProjeto(editado).publicacao.caminho, '/catalogo/versao');
    const versao = '2.0.0';
    const revisado = alterarGeral(editado, 'catalogo', { versao });
    const reaberto = await passarPelaSessao(t, revisado);
    const saida = prepararExportacao(reaberto);
    assert.deepEqual(reaberto.original, completo.original);
    assert.equal(origem(reaberto, 'conquistas', registros(reaberto.rascunho, 'conquistas')[0]), 'Modificado');
    assert.deepEqual(JSON.parse(saida.catalogo), { ...entrada, versao });
    fonte.ficha.conquistas[0].descricao = descricao;
    assert.deepEqual(JSON.parse(saida.guia), fonte);
    if (mapa) assert.deepEqual(JSON.parse(saida.mapa), JSON.parse(mapa));
    assert.equal(diagnosticarProjeto(reaberto).estado, 'publicavel');
  }
});

test('uma edição de instrução preserva o roteiro bruto, os vínculos e a revisão importada dos dois guias', async t => {
  const { alterarPasso, capitulosDe, passosDe, referencias, publicado, removerDoRoteiro } = await import('../src/editorial/roteiro.ts');
  const { alterarGeral } = await import('../src/editorial/editores.ts');
  for (const id of ['a-short-hike', 'elden-ring']) {
    const { projeto, fonte } = preparar(id);
    const mapa = id === 'elden-ring' ? lerConteudo('mapa-elden-ring') : undefined;
    const completo = mapa ? adicionarMapa(projeto, mapa, 'mapa-elden-ring.json') : projeto;
    const capitulo = capitulosDe(completo)[0];
    const passo = passosDe(capitulo)[0];
    assert.ok(publicado(completo, capitulo, passo));
    assert.throws(() => removerDoRoteiro(completo, capitulo, passo));
    if (mapa) {
      assert.equal(passo.id, 'torrent');
      assert.ok(referencias(completo, capitulo, passo).marcadores.some(v => v.includes('Primeiro Passo')));
      assert.ok(fonte.ficha.listas.some(l => l.colecionaveis));
    } else {
      assert.equal('id' in passo, false);
      const segundo = capitulosDe(completo)[1];
      assert.ok(referencias(completo, segundo, passosDe(segundo)[0]).legadas.some(m => m.id === 'feather-finder'));
    }
    const instrucoes = [...passo.instrucoes];
    instrucoes[0] += ' Confira o local.';
    const editado = alterarPasso(completo, capitulo, passo, { instrucoes });
    assert.equal(diagnosticarProjeto(editado).publicacao.caminho, '/catalogo/versao');
    const reaberto = await passarPelaSessao(t, editado);
    assert.deepEqual(reaberto.original, completo.original);
    const saida = prepararExportacao(reaberto);
    fonte.ficha.capitulos[0].passos[0].instrucoes = instrucoes;
    assert.deepEqual(JSON.parse(saida.guia), fonte);
    if (mapa) assert.deepEqual(JSON.parse(saida.mapa), JSON.parse(mapa));
    const revisado = alterarGeral(reaberto, 'catalogo', { versao: '2.0.0' });
    assert.equal(diagnosticarProjeto(revisado).estado, 'publicavel');
  }
});
