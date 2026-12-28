import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirProjeto, criarProjeto, importarGuia, serializarProjeto } from '../src/editorial/projeto.ts';
import { alterarGeral, fichaDe, guardarRegistro, listasCompativeis } from '../src/editorial/editores.ts';
import { alterarPreparacao, guardarBloco, duplicarBloco, moverBloco, preparacaoDe, mover } from '../src/editorial/preparacao.ts';
import { alterarCapitulo, alterarPasso, buscarRoteiro, capitulosDe, chave, criarCapitulo, criarPasso, identificarPasso, impedimento, passosDe, publicado, referencias, removerDoRoteiro, reorganizar, transferirPasso, vincularConquista } from '../src/editorial/roteiro.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { prepararExportacao } from '../src/editorial/intercambio.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';

const novo = () => criarProjeto('ilha', 'Ilha');
const ficha = p => fichaDe(p.rascunho);
const primeiro = p => capitulosDe(p)[0];
const etapa = p => passosDe(primeiro(p))[0];
const guia = () => {
  const p = criarCapitulo(novo(), 'Praia');
  return criarPasso(p, primeiro(p), 'Pegar bússola');
};

test('preparação conserva campos futuros, grupo e ordem dos parágrafos, com plano independente', () => {
  let p = alterarPreparacao(novo(), { aviso: 'Salve primeiro', futuro: null });
  p = guardarBloco(p, 'blocos', undefined, { titulo: 'Rota', grupo: 'acompanhamento', futuro: 9 });
  const bloco = preparacaoDe(p).blocos[0];
  p = guardarBloco(p, 'blocos', bloco, { titulo: 'Progresso', paragrafos: mover(['Antes', 'Depois'], 1, 0) });
  p = duplicarBloco(p, 'blocos', preparacaoDe(p).blocos[0]);
  p = moverBloco(p, 'blocos', 1, 0);
  const dados = preparacaoDe(p);
  assert.equal(dados.blocos[0].titulo, 'Progresso (cópia)');
  assert.deepEqual(dados.blocos[1], { titulo: 'Progresso', paragrafos: ['Depois', 'Antes'], grupo: 'acompanhamento', futuro: 9 });
  assert.equal(dados.futuro, null);
  assert.equal(dados.aviso, 'Salve primeiro');
  assert.equal('plano' in dados, false);
  p = guardarBloco(p, 'plano', undefined, { titulo: 'Explorar', paragrafos: ['Praia'] });
  assert.equal(preparacaoDe(p).plano.length, 1);
  assert.throws(() => guardarBloco(p, 'plano', undefined, { grupo: 'acompanhamento' }));
  p = guardarBloco(p, 'plano', preparacaoDe(p).plano[0]);
  assert.deepEqual(preparacaoDe(p), dados);
});

test('criação, edição e ordem preservam IDs, expansão e seleção da etapa', () => {
  let p = guardarRegistro(guia(), 'expansoes', undefined, { id: 'mar', titulo: 'Mar' });
  const selecionada = chave(etapa(p));
  p = alterarCapitulo(p, primeiro(p), { titulo: 'Costa', expansao: 'mar', local: 'Baía' });
  p = alterarPasso(p, primeiro(p), etapa(p), { titulo: 'Navegar', instrucoes: mover(['Nade', 'Aproxime-se'], 1, 0) });
  assert.equal(primeiro(p).id, 'praia');
  assert.equal(primeiro(p).expansao, 'mar');
  assert.equal(etapa(p).id, 'pegar-bussola');
  assert.deepEqual(etapa(p).instrucoes, ['Aproxime-se', 'Nade']);
  p = criarPasso(p, primeiro(p), 'Pegar bússola');
  assert.equal(primeiro(p).passos[1].id, 'pegar-bussola-2');
  p = reorganizar(p, primeiro(p), 0, 1);
  p = criarCapitulo(p, 'Praia');
  p = reorganizar(p, undefined, 0, 1);
  assert.equal(chave(capitulosDe(p)[1].passos[1]), selecionada);
  assert.equal(primeiro(p).id, 'praia-2');
  assert.throws(() => reorganizar(p, primeiro(p), 0, 1));
  assert.throws(() => alterarCapitulo(p, primeiro(p), { id: 'outro' }));
  assert.throws(() => alterarPasso(p, capitulosDe(p)[1], capitulosDe(p)[1].passos[1], { id: 'outro' }));
});

test('duplicação conserva textos e campos futuros, cria IDs e descarta vínculos contextuais', () => {
  let p = alterarGeral(guia(), 'ficha', { listas: [{ id: 'a', itens: [{ id: 'b' }] }] });
  p = alterarCapitulo(p, primeiro(p), { listas: ['a'] });
  p = alterarPasso(p, primeiro(p), etapa(p), { itens: ['b'], futuro: true });
  p = criarPasso(p, primeiro(p), etapa(p).titulo, etapa(p));
  const copia = primeiro(p).passos[1];
  assert.equal(copia.id, 'pegar-bussola-2');
  assert.equal(copia.futuro, true);
  assert.equal('itens' in copia, false);
  p = criarCapitulo(p, 'Praia', primeiro(p));
  const outro = capitulosDe(p)[1];
  assert.equal(outro.id, 'praia-2');
  assert.equal('listas' in outro, false);
  assert.equal('itens' in outro.passos[0], false);
  assert.equal(outro.passos[0].futuro, true);
  assert.equal(outro.passos[0].id, 'pegar-bussola-3');
  assert.equal(outro.passos[1].id, 'pegar-bussola-4');
  assert.deepEqual(etapa(p).itens, ['b']);
});

test('identificação explícita de etapa legada preserva original e proteção após reabertura', () => {
  const p = importarGuia(JSON.stringify({ ficha: { capitulos: [{ id: 'praia', passos: [{ titulo: 'Mar' }, { id: 'mar' }] }] } }), 'guia.json');
  const original = serializarProjeto(p);
  assert.throws(() => identificarPasso(p, primeiro(p), etapa(p), 'mar'), /já usado/);
  assert.throws(() => identificarPasso(p, primeiro(p), etapa(p), 'inválido'));
  assert.equal(serializarProjeto(p), original);
  assert.throws(() => removerDoRoteiro(p, primeiro(p), etapa(p)), /importada/);
  assert.throws(() => removerDoRoteiro(p, primeiro(p)), /importada/);
  const novo = identificarPasso(p, primeiro(p), etapa(p), 'mar-2');
  const salvo = abrirProjeto(serializarProjeto(novo));
  assert.equal(etapa(salvo).id, 'mar-2');
  assert.equal('id' in salvo.original.guia.ficha.capitulos[0].passos[0], false);
  assert.ok(publicado(salvo, primeiro(salvo), etapa(salvo)));
  assert.throws(() => removerDoRoteiro(salvo, primeiro(salvo), etapa(salvo)));
  assert.equal('passosIdentificados' in JSON.parse(prepararExportacao(salvo).guia), false);
});

test('âncoras em conflito são bloqueadas em rascunhos incompletos e IDs são locais ao capítulo', () => {
  let p = guia();
  assert.throws(() => criarCapitulo(p, 'praia-passo-pegar-bussola'), /conflito/);
  p = criarCapitulo(p, 'Cais');
  p = criarPasso(p, capitulosDe(p)[1], 'Pegar bússola');
  assert.throws(() => transferirPasso(p, primeiro(p), etapa(p), capitulosDe(p)[1]), /conflito/);
  assert.equal(etapa(p).id, 'pegar-bussola');
});

test('transferência e remoção de etapas novas respeitam dependências e preservam a identidade', () => {
  let p = criarCapitulo(guia(), 'Cais');
  const passo = etapa(p);
  p = transferirPasso(p, primeiro(p), passo, capitulosDe(p)[1]);
  assert.equal(primeiro(p).passos.length, 0);
  assert.equal(capitulosDe(p)[1].passos[0], passo);
  p = removerDoRoteiro(p, capitulosDe(p)[1], passo);
  p = removerDoRoteiro(p, primeiro(p));
  assert.equal(primeiro(p).id, 'cais');
});

test('conquistas preservam a ordem dos passos e impedem transferências e exclusões', () => {
  let p = criarCapitulo(guia(), 'Cais');
  p = criarPasso(p, primeiro(p), 'Falar');
  p = guardarRegistro(p, 'conquistas', undefined, { id: 'amigo', titulo: 'Amigo' });
  const meta = () => ficha(p).conquistas[0];
  p = vincularConquista(p, meta(), primeiro(p));
  p = vincularConquista(p, meta(), primeiro(p), primeiro(p).passos[1]);
  p = vincularConquista(p, meta(), primeiro(p), etapa(p));
  assert.deepEqual(meta().passos, ['falar', 'pegar-bussola']);
  p = reorganizar(p, primeiro(p), 1, 0);
  assert.deepEqual(meta().passos, ['falar', 'pegar-bussola']);
  assert.throws(() => vincularConquista(p, meta(), primeiro(p)), /Desvincule/);
  assert.throws(() => removerDoRoteiro(p, primeiro(p)), /Amigo/);
  assert.throws(() => transferirPasso(p, primeiro(p), etapa(p), capitulosDe(p)[1]), /Amigo/);
  p = vincularConquista(p, meta(), primeiro(p), etapa(p));
  assert.deepEqual(meta().passos, ['pegar-bussola']);
  p = vincularConquista(p, meta(), primeiro(p), primeiro(p).passos[1]);
  assert.equal('passos' in meta(), false);
  p = vincularConquista(p, meta(), primeiro(p));
  assert.equal('capitulo' in meta(), false);
});

test('listas e itens existentes conservam aplicabilidade e bloqueiam transferências de itens', () => {
  const lista = { id: 'colecao', titulo: 'Cartas', edicoes: ['pc'], itens: [{ id: 'carta', texto: 'Carta' }] };
  let p = alterarGeral(guia(), 'ficha', { listas: [lista], edicoes: [{ id: 'pc' }, { id: 'ps' }] });
  assert.throws(() => alterarCapitulo(p, primeiro(p), { listas: ['inexistente'] }));
  assert.throws(() => alterarPasso(p, primeiro(p), etapa(p), { itens: ['carta', 'carta'] }));
  p = alterarCapitulo(p, primeiro(p), { listas: ['colecao'] });
  p = alterarPasso(p, primeiro(p), etapa(p), { itens: ['carta'] });
  p = criarCapitulo(p, 'Cais');
  assert.deepEqual(listasCompativeis(ficha(p), { edicoes: ['pc'] }), [lista]);
  assert.deepEqual(listasCompativeis(ficha(p), {}), []);
  assert.throws(() => transferirPasso(p, primeiro(p), etapa(p), capitulosDe(p)[1]), /itens/);
  assert.deepEqual(ficha(p).listas, [lista]);
  assert.deepEqual(primeiro(p).listas, ['colecao']);
  assert.deepEqual(etapa(p).itens, ['carta']);
});

test('mapa distingue vínculos diretos, passos relacionados, destinos e revelação de spoilers', () => {
  const p = criarCapitulo(guia(), 'Cais');
  p.rascunho.mapa = { mapa: { regioes: [{ marcadores: [
    { titulo: 'Farol', capitulo: 'praia', passo: 'pegar-bussola', destinosNoMapa: ['outro'] },
    { titulo: 'Porto', identificador: 'outro', capitulo: 'cais', passosRelacionados: [{ capitulo: 'praia', passo: 'pegar-bussola' }] },
    { titulo: 'Segredo', spoiler: { revelar_na_etapa: 'praia' } },
  ] }] } };
  const mapa = structuredClone(p.rascunho.mapa);
  assert.match(impedimento(p, primeiro(p)), /revelação de spoiler/);
  assert.deepEqual(referencias(p, primeiro(p), etapa(p)).marcadores, ['Farol · etapa · destino Porto', 'Porto · etapa relacionada']);
  assert.throws(() => removerDoRoteiro(p, primeiro(p), etapa(p)), /Porto/);
  assert.throws(() => transferirPasso(p, primeiro(p), etapa(p), capitulosDe(p)[1]), /Farol/);
  assert.deepEqual(p.rascunho.mapa, mapa);
});

test('pesquisa e edição de um roteiro com 1200 etapas preservam a ordem e o alvo', () => {
  const capitulos = Array.from({ length: 40 }, (_, i) => ({
    id: 'cap-' + i, titulo: 'Capítulo ' + i, local: 'Norte',
    passos: Array.from({ length: 30 }, (_, j) => ({
      id: 'etapa-' + j, titulo: 'Etapa ' + j, onde: 'Sul', instrucoes: ['Caminhe até a árvore ' + i + '-' + j],
      conferir: 'Chegada', ...(j === 29 && { aviso: 'Ponto sem retorno' }),
    })),
  }));
  const p = alterarGeral(novo(), 'ficha', { capitulos });
  const antes = serializarProjeto(p);
  assert.equal(buscarRoteiro(capitulos, 'RETORNO').length, 40);
  assert.equal(buscarRoteiro(capitulos, 'sul').length, 1200);
  const [{ capitulo, passo }] = buscarRoteiro(capitulos, 'ARVORE 39-29');
  assert.equal(serializarProjeto(p), antes);
  const editado = alterarPasso(p, capitulo, passo, { conferir: 'Feito' });
  assert.equal(chave(capitulosDe(editado)[39].passos[29]), chave(passo));
  assert.equal(capitulosDe(editado)[0], capitulos[0]);
  assert.equal(capitulosDe(editado)[39].passos[29].conferir, 'Feito');
});

test('sessão desfaz, refaz e recupera operações editoriais em rascunho incompleto', async t => {
  const p = guia();
  const selecionada = chave(etapa(p));
  let recuperacao;
  const sessao = new SessaoDeProjeto('teste', p, null, false, {
    gravarRecuperacao: async ({ texto }) => { recuperacao = texto; },
    gravarProjeto: async () => null,
  });
  t.after(() => sessao.suspender(true));
  const editado = alterarPasso(p, primeiro(p), etapa(p), { instrucoes: ['Primeira', 'Segunda'] });
  sessao.alterar(editado);
  sessao.alterar(duplicarBloco(guardarBloco(editado, 'blocos', undefined, {}), 'blocos', { titulo: 'Plano', paragrafos: ['A'] }));
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, editado);
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, p);
  sessao.refazer();
  assert.equal(chave(etapa(sessao.ler().projeto)), selecionada);
  await sessao.salvar('automatico');
  const salvo = abrirProjeto(recuperacao);
  assert.deepEqual(salvo, editado);
  assert.equal(diagnosticarProjeto(salvo).estado, 'rascunho');
  assert.equal(salvo.rascunho.catalogo.versao, '1.0.0');
});

test('rascunho novo aceita preparação e roteiro completos, com validação de foto, vídeo e lacunas', () => {
  let p = guia();
  p = alterarGeral(p, 'catalogo', {
    plataformas: ['Xbox'], semPerdiveis: true,
    estimativas: { dificuldade: { minimo: 2 }, tempo: { minimo: 3 } },
    ficha: { formato: 1, resumo: 'Uma ilha' },
  });
  p = alterarGeral(p, 'ficha', {
    descricao: 'Um guia de teste', edicoes: [{ id: 'xbox', plataforma: 'xbox', rotulo: 'Xbox' }],
    capturas: Array.from({ length: 7 }, (_, i) => ({
      imagem: 'https://kawan-bastos.github.io/casa-da-platina/midias/teste/' + i + '.webp', descricao: 'Cena ' + i,
    })),
  });
  p = alterarPreparacao(p, { aviso: 'Guarde um save.' });
  p = alterarCapitulo(p, primeiro(p), { local: 'Baía' });
  assert.equal(diagnosticarProjeto(p).estado, 'rascunho');
  const video = { video: 'abcdefghijk', canal: 'Canal', titulo: 'Travessia', inicio: 1, fim: 9 };
  const foto = { imagem: ficha(p).capturas[0].imagem, descricao: 'Porto' };
  p = { ...p, urlsConfirmadas: ficha(p).capturas.map(c => c.imagem) };
  p = alterarPasso(p, primeiro(p), etapa(p), {
    onde: 'Baía', instrucoes: ['Fale com o guia.'], conferir: 'Veja a bússola.', foto, video,
  });
  assert.equal(diagnosticarProjeto(p).estado, 'publicavel');
  const errado = alterarPasso(p, primeiro(p), etapa(p), { video: { ...video, fim: 1 } });
  assert.equal(diagnosticarProjeto(errado).estado, 'invalido');
  assert.equal(diagnosticarProjeto(errado).estrutural.caminho, '/ficha/capitulos/0/passos/0/video');
  const externo = alterarPasso(p, primeiro(p), etapa(p), { foto: { ...foto, imagem: 'https://example.org/foto.jpg' } });
  assert.equal(diagnosticarProjeto(externo).estrutural.caminho, '/ficha/capitulos/0/passos/0/foto/imagem');
});
