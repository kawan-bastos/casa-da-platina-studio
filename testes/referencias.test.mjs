import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { abrirProjeto, importarGuia, revisaoDoContrato, serializarProjeto } from '../src/editorial/projeto.ts';
import { adicionarCatalogo, adicionarMapa, lerCatalogoImportado, prepararExportacao } from '../src/editorial/intercambio.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';

const checkout = process.env.CASA_DA_PLATINA_CHECKOUT ?? fileURLToPath(new URL('../../Casa-da-Platina', import.meta.url));
const lerArquivo = (caminho) => execFileSync('git', ['-C', checkout, 'show', `${revisaoDoContrato}:${caminho}`], {
  encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
});
const lerConteudo = (nome) => lerArquivo(`conteudo/${nome}.json`);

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

test('A Short Hike mantém os passos sem ID, a ordem do roteiro e as chaves Steam', () => {
  const { entrada, fonte, projeto } = preparar('a-short-hike');
  const reaberto = abrirProjeto(serializarProjeto(projeto));
  const saida = prepararExportacao(reaberto);
  const ficha = JSON.parse(saida.guia);
  assert.deepEqual(ficha, fonte);
  assert.deepEqual(JSON.parse(saida.catalogo), entrada);
  assert.deepEqual(reaberto.original, reaberto.rascunho);
  assert.equal(ficha.ficha.capitulos.flatMap((capitulo) => capitulo.passos).filter((passo) => !Object.hasOwn(passo, 'id')).length, 16);
  assert.equal(ficha.ficha.edicoes[0].steam.conquistas['feather-finder'], 'TenFeathers');
  assert.equal(diagnosticarProjeto(reaberto).estado, 'publicavel');
});

test('Elden Ring mantém PS4 e PS5, dados de Steam, vínculos e terreno em blocos', () => {
  const { entrada, fonte, projeto } = preparar('elden-ring');
  assert.match(diagnosticarProjeto(projeto).pendencias[0], /mapa/);
  const mapa = JSON.parse(lerConteudo('mapa-elden-ring'));
  mapa.mapa.regioes[0].campoFuturo = { ausenteNaInterface: null };
  const completo = adicionarMapa(projeto, JSON.stringify(mapa), 'mapa-elden-ring.json');
  const reaberto = abrirProjeto(serializarProjeto(completo));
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

test('as três fontes legadas reais são preservadas em leitura', () => {
  for (const nome of ['guia-the-witcher-3', 'guia-cuphead', 'roteiro-silent-hill-2']) {
    const fonte = lerConteudo(nome);
    const projeto = importarGuia(fonte, `${nome}.json`);
    assert.equal(projeto.formatoOrigem, 'guia legado');
    assert.deepEqual(JSON.parse(prepararExportacao(projeto).original), JSON.parse(fonte));
  }
});
