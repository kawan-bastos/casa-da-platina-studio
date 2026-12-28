import assert from 'node:assert/strict';
import test from 'node:test';
import { farol, png } from './farol.mjs';
import { criarProjeto, serializarProjeto } from '../src/editorial/projeto.ts';
import { alternar, contexto, iniciar, projetarPrevia, reconciliar, revelar } from '../src/editorial/previa.ts';
import { incluirImagem, indexarMidias } from '../src/editorial/biblioteca.ts';
import { prepararExportacao } from '../src/editorial/intercambio.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { chave } from '../src/editorial/roteiro.ts';

test('um rascunho vazio ou parcialmente inválido mantém as seções disponíveis e os índices brutos', () => {
  const projeto = criarProjeto('farol', 'Farol');
  const vazio = projetarPrevia(projeto.rascunho);
  assert.deepEqual(vazio.validas, []);
  assert.deepEqual(contexto(vazio).metas, []);
  const ficha = projeto.rascunho.guia.ficha;
  ficha.edicoes = [false, { id: 'xbox', plataforma: 'xbox' }];
  ficha.capitulos = [null, { id: 'casa', passos: [false, { titulo: 'Suba' }] }];
  ficha.conquistas = [{ id: 'luz', capitulo: 'casa', passos: ['ausente'] }, { id: 'luz' }];
  ficha.listas = 'inválido';
  const p = projetarPrevia(projeto.rascunho);
  assert.equal(p.validas.length, 0);
  assert.equal(p.porMeta.has('luz'), false);
  const capitulo = p.porCapitulo.get('casa');
  const passo = p.passos.get(capitulo)[0];
  assert.equal(p.caminho(passo), '/ficha/capitulos/1/passos/1');
  assert.ok(p.invalidos.includes('/ficha/conquistas/0/passos/0'));
  assert.ok(p.invalidos.includes('/ficha/listas'));
  assert.equal(passo.id, undefined);
  assert.equal(reconciliar(p, contexto(p), { ...iniciar(), capitulo: chave(capitulo), passo: chave(passo) }).passo, chave(passo));
});

test('a edição controla a cobertura, os grupos, a platina e os itens disponíveis', () => {
  const { rascunho } = farol();
  const ficha = rascunho.guia.ficha;
  ficha.edicoes.push(
    { id: 'steam', plataforma: 'steam', rotulo: 'Steam', steam: { appId: 7, conquistas: { luz: 'Luz' } } },
    { id: 'ps4', plataforma: 'playstation', rotulo: 'PS4', platina: 'trofeu' },
    { id: 'ps5', plataforma: 'playstation', rotulo: 'PS5', platina: 'trofeu' },
  );
  ficha.expansoes.push({ id: 'praia', titulo: 'Praia' });
  ficha.conquistas.push(
    { id: 'trofeu', capitulo: 'casa', edicoes: ['ps4', 'ps5'] },
    { id: 'areia', expansao: 'praia', edicoes: ['ps5'], capitulo: 'casa' },
  );
  ficha.listas[0].edicoes = ['xbox', 'ps5'];
  const p = projetarPrevia(rascunho);
  const [xbox, steam, ps4, ps5] = p.validas.map(e => contexto(p, e));
  assert.equal(xbox.listas.length, 1);
  assert.equal(steam.listas.length, 0);
  assert.equal(steam.conferirSteam('luz'), undefined);
  assert.equal(ps4.expansoes.length, 0);
  assert.equal(ps5.expansoes.length, 1);
  assert.equal(ps5.platina.id, 'trofeu');
  assert.deepEqual(ps5.base.map(m => m.id), ['luz']);
  const marcas = { ...iniciar(), conquistas: new Set(['luz', 'areia']), itens: new Set(['lente']) };
  assert.deepEqual([...reconciliar(p, ps4, marcas).conquistas], ['luz']);
  assert.equal(reconciliar(p, ps4, marcas).itens.size, 0);
  assert.equal(reconciliar(p, ps5, marcas).itens.size, 1);
});

test('o progresso usa o capítulo marcado e a ordem do rascunho para revelar spoilers', () => {
  const { rascunho } = farol();
  rascunho.guia.ficha.capitulos.push({ id: 'torre', passos: [] });
  const p = projetarPrevia(rascunho);
  const s = iniciar();
  assert.equal(revelar(p, s, 'casa'), false);
  s.spoilers = 'baseado_no_progresso';
  assert.equal(revelar(p, s, 'casa'), false);
  s.atual = 'casa';
  assert.equal(revelar(p, s, 'torre'), false);
  s.atual = 'torre';
  assert.equal(revelar(p, s, 'casa'), true);
  assert.equal(revelar(p, s, 'ausente'), false);
  s.spoilers = 'completo';
  assert.equal(revelar(p, s, 'torre'), true);
});

test('a simulação, a biblioteca local e a atualização da prévia preservam a sessão e a exportação', () => {
  const { projeto, local } = incluirImagem(farol(), png);
  const { catalogo, guia } = projeto.rascunho;
  catalogo.ficha.imagem = local.referencia;
  guia.ficha.capa = guia.ficha.capturas[0].imagem;
  const sessao = new SessaoDeProjeto('farol', projeto, 'farol.platina-studio', false);
  const anterior = sessao.ler();
  const exportacao = prepararExportacao(projeto);
  const texto = serializarProjeto(projeto);
  const p = projetarPrevia(projeto.rascunho);
  assert.equal(p.capa, local.referencia);
  assert.equal(indexarMidias(projeto).find(m => m.referencia === p.capa).local, local);
  const ctx = contexto(p, p.validas[0]);
  const s = iniciar();
  s.conquistas = alternar(s.conquistas, 'luz');
  s.itens = alternar(s.itens, 'lente');
  s.atual = 'casa';
  assert.equal(ctx.porPasso.get(p.capitulos[0].passos[0])[0].id, 'luz');
  assert.equal(p.refs.refsItens.get('lente')[0].tipo, 'Roteiro');
  assert.equal(iniciar().itens.size, 0);
  assert.equal(sessao.ler(), anterior);
  assert.equal(sessao.podeDesfazer, false);
  assert.equal(serializarProjeto(projeto), texto);
  assert.deepEqual(prepararExportacao(projeto), exportacao);
  const nova = projetarPrevia({ ...projeto.rascunho, guia: { ficha: { ...guia.ficha, listas: [] } } });
  const atual = reconciliar(nova, contexto(nova, nova.validas[0]), s);
  assert.equal(atual.itens.size, 0);
  assert.equal(atual.conquistas.has('luz'), true);
  assert.equal(atual.atual, 'casa');
});
