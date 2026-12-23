import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirProjeto, criarProjeto, importarGuia, serializarProjeto } from '../src/editorial/projeto.ts';
import { adicionarCatalogo, adicionarMapa, lerCatalogoImportado, prepararExportacao } from '../src/editorial/intercambio.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';

function exemplo() {
  return {
    ficha: {
      descricao: 'Um guia de teste.',
      edicoes: [{ id: 'xbox', plataforma: 'xbox', rotulo: 'Xbox' }],
      expansoes: [],
      preparacao: { aviso: 'O roteiro revela o final.', blocos: [] },
      capitulos: [{ id: 'inicio', titulo: 'Início', local: 'Vila', passos: [{
        titulo: 'Saia de casa', onde: 'Vila', instrucoes: ['Abra a porta.'], conferir: 'Você chegou à rua.',
      }] }],
      conquistas: [], listas: [],
      capturas: [1, 2, 3, 4, 5, 6, 7].map((i) => ({
        imagem: `https://kawan-bastos.github.io/casa-da-platina/midias/exemplo/teste-${i}.webp`, descricao: `Cena ${i}`,
      })),
    },
  };
}

const entrada = {
  id: 'exemplo', versao: '1.0.0', titulo: 'Exemplo', plataformas: ['Xbox'],
  estimativas: { dificuldade: { minimo: 2 }, tempo: { minimo: 3 } }, semPerdiveis: true,
  ficha: { formato: 1, resumo: 'Guia da vila', dadoFuturo: ['X', null, 'x'] },
};

function importarComCatalogo(guia = exemplo(), catalogo = entrada) {
  const projeto = importarGuia(JSON.stringify(guia), 'guia-exemplo.json');
  return adicionarCatalogo(projeto, catalogo, 'catalogo.json');
}

test('cria, salva e reabre um projeto incompleto', () => {
  assert.throws(() => criarProjeto('../', 'Teste'), /ID/);
  const projeto = criarProjeto('guia-novo', 'Guia novo');
  const reaberto = abrirProjeto(serializarProjeto(projeto));
  assert.deepEqual(reaberto, projeto);
  assert.equal(diagnosticarProjeto(reaberto).estado, 'rascunho');
  assert.equal(JSON.parse(prepararExportacao(reaberto).catalogo).id, 'guia-novo');
  assert.throws(() => abrirProjeto(serializarProjeto(projeto).replace('"versaoProjeto":1', '"versaoProjeto":2')), /ainda não é suportada/);
});

test('preserva o JSON bruto e o original independente após editar um campo', () => {
  const guia = exemplo();
  guia.ficha.capitulos[0].passos[0].futuro = { campoVazio: '', campoNulo: null, itens: [2, 0, 1] };
  const projeto = importarComCatalogo(guia);
  const { catalogo, guia: exportado } = prepararExportacao(abrirProjeto(serializarProjeto(projeto)));
  assert.deepEqual(JSON.parse(exportado), guia);
  assert.deepEqual(JSON.parse(catalogo), entrada);
  assert.equal('id' in JSON.parse(exportado).ficha.capitulos[0].passos[0], false);
  const alterado = { ...projeto, rascunho: { ...projeto.rascunho, guia: { ficha: { ...guia.ficha, descricao: 'Nova descrição' } } } };
  assert.equal(abrirProjeto(serializarProjeto(alterado)).original.guia.ficha.descricao, guia.ficha.descricao);
  assert.equal(diagnosticarProjeto(alterado).publicacao.caminho, '/catalogo/versao');
  alterado.rascunho.catalogo = { ...entrada, versao: '1.0.1' };
  assert.equal(diagnosticarProjeto(alterado).estado, 'publicavel');
  alterado.rascunho.guia.ficha.capitulos = [{ ...guia.ficha.capitulos[0], id: 'outro-capitulo' }];
  assert.equal(diagnosticarProjeto(alterado).publicacao.codigo, 'identidade_alterada');
});

test('preserva números que não cabem em Number e chaves com significado especial no JavaScript', () => {
  const original = '{"ficha":{},"futuros":[9007199254740993,1e400,1e-500,-0,0.1234567890123456789],"__proto__":{"preservado":true}}';
  const projeto = abrirProjeto(serializarProjeto(importarGuia(original, 'guia-teste.json')));
  const saida = prepararExportacao(projeto).guia;
  assert.equal(saida.replace(/\s/g, ''), original);
  assert.equal(Object.getPrototypeOf(projeto.rascunho.guia), Object.prototype);
});

test('distingue a leitura estrutural de regras editoriais e revisões', () => {
  const projeto = importarComCatalogo();
  assert.equal(diagnosticarProjeto(projeto).estado, 'publicavel');
  const apenasCatalogo = { ...projeto, rascunho: { ...projeto.rascunho, catalogo: { ...entrada, titulo: 'Novo título' } } };
  assert.equal(diagnosticarProjeto(apenasCatalogo).estado, 'publicavel');
  const guia = exemplo();
  delete guia.ficha.capturas;
  assert.equal(diagnosticarProjeto(importarComCatalogo(guia)).estado, 'estrutural');
  const aviso = diagnosticarProjeto(importarComCatalogo(guia)).publicacao;
  assert.equal(aviso.caminho, '/ficha/capturas');
  assert.equal(aviso.codigo, 'regra_editorial');
});

test('valida identificador e revisão de um pacote antes de aceitar complementos', () => {
  const guia = { ...exemplo(), id: 'exemplo', versao: '1.0.0', versao_esquema: 2 };
  const projeto = importarGuia(JSON.stringify(guia), '1.0.0.json');
  assert.throws(() => adicionarCatalogo(projeto, { ...entrada, id: 'outro' }, 'entrada.json'), /ID/);
  assert.throws(() => adicionarCatalogo(projeto, { ...entrada, versao: '1.0.1' }, 'entrada.json'), /versão/);
  assert.deepEqual(JSON.parse(prepararExportacao(adicionarCatalogo(projeto, entrada, 'entrada.json')).guia), guia);
  const comMapa = adicionarCatalogo(projeto, { ...entrada, mapa: { formato: 2, versao: '2.0.0' } }, 'entrada.json');
  assert.equal(diagnosticarProjeto(comMapa).estado, 'rascunho');
  assert.match(diagnosticarProjeto(comMapa).pendencias[0], /mapa/);
  assert.throws(() => adicionarMapa(comMapa, '{"mapa":{},"id":"exemplo","versao":"1.0.0","versao_esquema":2}', 'mapa.json'), /versão/);
  assert.equal(diagnosticarProjeto(adicionarMapa(comMapa, '{"mapa":{}}', 'mapa.json')).estrutural.caminho, '/mapa');
});

test('lê a entrada ou o catálogo completo e mantém a pendência do guia isolado', () => {
  const projeto = importarGuia(JSON.stringify(exemplo()), 'guia-exemplo.json');
  assert.match(diagnosticarProjeto(projeto).pendencias[0], /catálogo/);
  assert.deepEqual(lerCatalogoImportado(JSON.stringify(entrada)), [entrada]);
  assert.deepEqual(lerCatalogoImportado(JSON.stringify({ versao_esquema: 1, guias: [{ id: 'cuphead' }, entrada] })), [entrada]);
  assert.throws(() => lerCatalogoImportado(JSON.stringify({ versao_esquema: 1, guias: [entrada, entrada] })), /repetidos/);
});

test('preserva formatos não suportados e rejeita arquivos inválidos', () => {
  for (const [dados, formato] of [
    [{ manifesto: {}, ficha: {} }, 'pacote local instalável'],
    [{ id: 'cuphead', versao_esquema: 1 }, 'guia legado'],
    [{ id: 'silent-hill-2-remake', versao_esquema: 1 }, 'guia legado'],
    [{ id: 'the-witcher-3', versao_esquema: 1 }, 'guia legado'],
    [{ ficha: {}, versao_esquema: 3 }, 'formato desconhecido'],
    [[false, null, ['formato futuro']], 'formato desconhecido'],
  ]) {
    const projeto = importarGuia(JSON.stringify(dados), 'original.json');
    assert.equal(projeto.tipo, 'leitura');
    assert.equal(projeto.formatoOrigem, formato);
    assert.deepEqual(JSON.parse(prepararExportacao(abrirProjeto(serializarProjeto(projeto))).original), dados);
  }
  assert.throws(() => importarGuia('{quebrado', 'fonte.json'), /JSON válido/);
  assert.throws(() => abrirProjeto('{"ficha":{}}'), /Selecione um projeto/);
  assert.throws(() => importarGuia('{"mapa":{}}', 'mapa.json'), /complementar/);
  const fichaInvalida = importarGuia('{"ficha":null}', 'guia.json');
  assert.equal(diagnosticarProjeto(fichaInvalida).estrutural.caminho, '/ficha');
});
