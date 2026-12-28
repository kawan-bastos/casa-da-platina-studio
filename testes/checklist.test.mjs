import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adicionarItens, alterarItem, alterarLista, criarLista, indexarChecklist, preverItens,
  removerChecklist, reordenarChecklist, transferirItem, vincularLista,
} from '../src/editorial/checklist.ts';
import { alterarGeral } from '../src/editorial/editores.ts';
import { abrirProjeto, criarProjeto, serializarProjeto } from '../src/editorial/projeto.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { diagnosticarProjeto } from '../src/editorial/validacao.ts';
import { farol } from './farol.mjs';

test('o lote ignora linhas vazias, avisa sobre repetições e reserva IDs em toda a ficha', () => {
  const p = farol();
  const { projeto, lista } = criarLista(p, 'Cartas');
  const texto = '  Lente da gaveta \r\n\n Árvore\n arvore \r  !!!\n' + 'a'.repeat(120);
  const antes = serializarProjeto(projeto);
  const previa = preverItens(indexarChecklist(projeto), lista, texto);
  assert.deepEqual(previa.map(v => v.repetido), [false, true, true, false, false]);
  assert.deepEqual(previa.map(v => v.item.id), ['lente-da-gaveta', 'arvore', 'arvore-2', 'registro', 'a'.repeat(100)]);
  assert.equal(serializarProjeto(projeto), antes);
  assert.throws(() => adicionarItens(projeto, lista, ' \n '));
  const novo = adicionarItens(projeto, lista, texto).projeto;
  const [origem, cartas] = indexarChecklist(novo).listas;
  assert.deepEqual(cartas.itens, previa.map(v => v.item));
  const repetido = preverItens(indexarChecklist(novo), cartas, 'ÁRVORE')[0];
  assert.equal(repetido.repetido, true);
  assert.equal(repetido.item.id, 'arvore-3');
  const outro = adicionarItens(novo, origem, 'Árvore').projeto;
  assert.equal(indexarChecklist(outro).listas[0].itens.at(-1).id, 'arvore-3');
});

test('criação, edição, duplicação e ordem preservam campos extras e vínculos do original', () => {
  const p = farol();
  const ficha = p.rascunho.guia.ficha;
  const lista = { ...ficha.listas[0], futuro: null, itens: [{ ...ficha.listas[0].itens[0], extra: [3, 1] }] };
  const base = alterarGeral(p, 'ficha', { listas: [lista] });
  const copia = criarLista(base, lista.titulo, lista);
  assert.equal(copia.lista.id, 'objetos-2');
  assert.equal(copia.lista.futuro, null);
  assert.equal(copia.lista.colecionaveis, true);
  assert.deepEqual(copia.lista.itens[0].extra, [3, 1]);
  assert.notEqual(copia.lista.itens[0].id, lista.itens[0].id);
  assert.deepEqual(indexarChecklist(copia.projeto).referencias(copia.lista), []);
  const novo = adicionarItens(copia.projeto, copia.lista, '', copia.lista.itens[0]);
  const atual = indexarChecklist(novo.projeto).listas[1];
  assert.notEqual(novo.item.id, atual.itens[0].id);
  const editado = alterarItem(novo.projeto, atual, novo.item, 'Chave');
  const renomeado = alterarLista(editado, indexarChecklist(editado).listas[1], { titulo: 'Achados', colecionaveis: false });
  const ordenado = reordenarChecklist(renomeado, 1, 0, indexarChecklist(renomeado).listas[1]);
  const [primeira, segunda] = indexarChecklist(reordenarChecklist(ordenado, 1, 0)).listas;
  assert.equal(primeira.titulo, 'Achados');
  assert.equal(primeira.itens[0].texto, 'Chave');
  assert.deepEqual(primeira.itens[0].extra, [3, 1]);
  assert.deepEqual(segunda, lista);
});

test('a transferência conserva a identidade, permite desfazer e sinaliza a lista vazia', () => {
  const { projeto, lista } = criarLista(criarProjeto('jogo', 'Jogo'), 'Origem');
  const inserido = adicionarItens(projeto, lista, 'Chave');
  const destino = criarLista(inserido.projeto, 'Destino');
  const [origem, outra] = indexarChecklist(destino.projeto).listas;
  const sessao = new SessaoDeProjeto('teste', destino.projeto, null, false);
  sessao.alterar(transferirItem(destino.projeto, origem, inserido.item, outra));
  const indice = indexarChecklist(sessao.ler().projeto);
  assert.equal(indice.problemaLista(indice.listas[0]), 'Adicione itens');
  assert.equal(indice.listas[1].itens[0], inserido.item);
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, destino.projeto);
  sessao.refazer();
  const semItem = removerChecklist(sessao.ler().projeto, indice.listas[1], inserido.item);
  assert.equal(indexarChecklist(removerChecklist(semItem, indice.listas[0])).listas.length, 1);
});

test('referências de conquista, capítulo, passo e mapa impedem exclusão e transferência', () => {
  const p = farol();
  const { projeto, lista } = criarLista(p, 'Destino');
  const origem = indexarChecklist(projeto).listas[0];
  const item = origem.itens[0];
  const mapa = { mapa: { regioes: [{ marcadores: [{ itens: [item.id] }] }] } };
  const vinculado = { ...projeto, rascunho: { ...projeto.rascunho, mapa } };
  const indice = indexarChecklist(vinculado);
  assert.deepEqual(indice.referencias(origem).map(r => r.tipo), ['Conquista', 'Roteiro', 'Roteiro', 'Mapa']);
  assert.throws(() => removerChecklist(vinculado, origem), /referências/);
  assert.throws(() => transferirItem(vinculado, origem, item, lista), /referências/);
  const ausente = alterarGeral(projeto, 'catalogo', { mapa: { formato: 2, versao: '1.0.0' } });
  assert.throws(() => removerChecklist(ausente, lista), /mapa anunciado/);
});

test('a proteção de identidade e cobertura publicada permanece após reabrir', () => {
  const p = farol();
  const salvo = abrirProjeto(serializarProjeto({ ...p, original: p.rascunho }));
  const { projeto, lista } = criarLista(salvo, 'Outra');
  const origem = indexarChecklist(projeto).listas[0];
  assert.throws(() => removerChecklist(projeto, origem), /importada/);
  assert.throws(() => removerChecklist(projeto, origem, origem.itens[0]), /importada/);
  assert.throws(() => transferirItem(projeto, origem, origem.itens[0], lista), /importada/);
  assert.throws(() => alterarLista(projeto, origem, { edicoes: [] }), /publicadas/);
  const restrito = alterarLista(projeto, lista, { edicoes: [] });
  const meta = restrito.rascunho.guia.ficha.conquistas[0];
  assert.throws(() => vincularLista(restrito, indexarChecklist(restrito).listas[1], meta), /cobrem/);
});

test('um ID repetido entre listas é sinalizado no índice e no diagnóstico oficial', () => {
  const p = farol();
  const uma = p.rascunho.guia.ficha.listas[0];
  const outra = { ...uma, id: 'outra', titulo: 'Outra' };
  const conflito = alterarGeral(p, 'ficha', { listas: [uma, outra] });
  const indice = indexarChecklist(conflito);
  assert.equal(indice.problemaItem(uma.itens[0]), 'ID duplicado na ficha');
  assert.throws(() => removerChecklist(conflito, outra), /duplicados/);
  assert.equal(diagnosticarProjeto(conflito).estrutural.caminho, '/ficha/listas/1/itens/0/id');
});

test('um lote de 2.000 itens é uma alteração reversível e recuperável pelo autosave', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const { projeto, lista } = criarLista(farol(), 'Objetos');
  const lote = Array.from({ length: 2000 }, (_, i) => 'Gema ' + i).join('\n');
  const copias = [];
  const sessao = new SessaoDeProjeto('teste', projeto, null, false, {
    gravarRecuperacao: async ({ texto }) => copias.push(abrirProjeto(texto)),
    gravarProjeto: async () => null,
  });
  sessao.alterar(adicionarItens(projeto, lista, lote).projeto);
  sessao.desfazer();
  assert.equal(sessao.ler().projeto, projeto);
  sessao.refazer();
  t.mock.timers.tick(1500);
  await sessao.esperarGravacoes();
  assert.equal(copias.length, 1);
  const itens = indexarChecklist(copias[0]).listas[1].itens;
  assert.equal(new Set(itens.map(i => i.id)).size, 2000);
  assert.equal(itens.at(-1).texto, 'Gema 1999');
  assert.deepEqual(copias[0], sessao.ler().projeto);
});
