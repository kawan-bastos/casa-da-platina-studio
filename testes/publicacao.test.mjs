import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirProjeto, criarProjeto, importarGuia, serializarProjeto } from '../src/editorial/projeto.ts';
import { adicionarCatalogo, adicionarMapa, prepararExportacao } from '../src/editorial/intercambio.ts';
import { alterarGeral, alterarRevisaoDoMapa } from '../src/editorial/editores.ts';
import { destino, incluirImagem, prepararImagem } from '../src/editorial/biblioteca.ts';
import { criterios } from '../src/editorial/conferencia.ts';
import { prepararContribuicao } from '../src/editorial/publicacao.ts';
import { diagnosticarProjeto, destinoDoDiagnostico } from '../src/editorial/validacao.ts';
import { editorDoCaminho, valorNoCaminho } from '../src/editorial/navegacao.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';

import { farol, png } from './farol.mjs';
import { empacotarConteudoOficial, serializarConteudoOficial } from '../src/contrato-dos-guias/publicacao.ts';

function importar(p = farol()) {
  const { guia, catalogo } = p.rascunho;
  return adicionarCatalogo(importarGuia(JSON.stringify(guia), 'guia-farol-da-serra.json'), catalogo, 'entrada.json');
}

test('separa rascunho e contribuição, preserva os dados e registra somente as declarações', () => {
  const incompleto = criarProjeto('farol', 'Farol');
  assert.throws(() => prepararContribuicao(incompleto));
  assert.ok(prepararExportacao(incompleto).guia);
  const projeto = { ...farol(), revisaoEditorial: criterios, conferencia: { autorizacao: 'Nota privada' },
    origem: { guia: 'C:\\privado\\guia.json' } };
  const salvo = serializarProjeto(projeto);
  const reaberto = abrirProjeto(salvo);
  const pacote = prepararContribuicao(reaberto, new Date('2026-01-01T12:00:00Z'));
  assert.equal(diagnosticarProjeto(reaberto).revisado, true);
  assert.deepEqual(JSON.parse(pacote.guia), projeto.rascunho.guia);
  assert.deepEqual(JSON.parse(pacote.catalogo), projeto.rascunho.catalogo);
  assert.equal(pacote.mapa, undefined);
  assert.match(pacote.relatorio, /2026-01-01T12:00:00/);
  assert.match(pacote.relatorio, /Autorizações de uso · Registrada/);
  assert.doesNotMatch(pacote.relatorio, /privado|Nota privada|C:\\/);
  assert.equal(serializarProjeto(reaberto), salvo);
  const sessao = new SessaoDeProjeto('teste', reaberto, null, false);
  sessao.alterar(alterarGeral(reaberto, 'ficha', { descricao: 'Outra descrição' }));
  assert.equal(sessao.ler().projeto.revisaoEditorial, undefined);
  sessao.desfazer();
  assert.deepEqual(sessao.ler().projeto.revisaoEditorial, criterios);
});

test('o primeiro erro da ficha é navegável e a próxima correção atualiza o diagnóstico', () => {
  const p = farol();
  const ficha = p.rascunho.guia.ficha;
  const etapa = ficha.capitulos[0].passos[0];
  const invalido = alterarGeral(p, 'ficha', { descricao: '', capitulos: [{ ...ficha.capitulos[0], passos: [{ ...etapa, onde: '' }] }] });
  assert.equal(diagnosticarProjeto(invalido).estrutural.caminho, '/ficha/descricao');
  const corrigido = alterarGeral(invalido, 'ficha', { descricao: ficha.descricao });
  const erro = diagnosticarProjeto(corrigido).estrutural;
  assert.equal(erro.caminho, '/ficha/capitulos/0/passos/0/onde');
  assert.equal(editorDoCaminho(erro.caminho), 'roteiro');
  assert.equal(valorNoCaminho(corrigido.rascunho, erro.caminho), '');
  for (const [caminho, editor] of [
    ['/ficha/listas/0/itens/0/id', 'checklist'], ['/ficha/conquistas/0/capitulo', 'conquistas'],
    ['/ficha/edicoes/0/steam/conquistas', 'edicoes'], ['/ficha/fontes/0/endereco', 'fontes'],
    ['/ficha/capturas/2/imagem', 'midias'], ['/catalogo/mapa/versao', 'mapas'],
    ['/mapa/regioes/0/marcadores/1', 'mapas'],
  ]) assert.equal(editorDoCaminho(caminho), editor);
});

test('bloqueia IDs repetidos, referências inexistentes, cobertura incompatível e pendências Steam', () => {
  const p = farol();
  const f = p.rascunho.guia.ficha;
  const meta = f.conquistas[0];
  for (const [campos, codigo] of [
    [{ conquistas: [meta, meta] }, 'id_duplicado'],
    [{ conquistas: [{ ...meta, capitulo: 'inexistente' }] }, 'referencia_invalida'],
    [{ edicoes: [...f.edicoes, { id: 'ps4', plataforma: 'playstation', rotulo: 'PS4' }],
      listas: [{ ...f.listas[0], edicoes: ['xbox'] }] }, 'referencia_invalida'],
    [{ edicoes: [{ id: 'steam', plataforma: 'steam', rotulo: 'Steam' }] }, 'regra_editorial'],
  ]) {
    let alterado = alterarGeral(p, 'ficha', campos);
    if (campos.edicoes) alterado = alterarGeral(alterado, 'catalogo', { plataformas: campos.edicoes.map(e => e.plataforma) });
    assert.ok(diagnosticarProjeto(alterado).diagnosticos.some(d => d.codigo === codigo));
    assert.throws(() => prepararContribuicao(alterado));
  }
});

test('exige revisão somente para o conteúdo alterado e preserva a identidade publicada', () => {
  const p = importar();
  assert.equal(diagnosticarProjeto(p).alteracoes.length, 0);
  assert.doesNotThrow(() => prepararContribuicao(alterarGeral(p, 'catalogo', { titulo: 'Farol' })));
  const f = p.rascunho.guia.ficha;
  const novo = alterarGeral(p, 'ficha', { conquistas: [...f.conquistas, { ...f.conquistas[0], id: 'outra', titulo: 'Outra' }] });
  assert.equal(diagnosticarProjeto(novo).publicacao.caminho, '/catalogo/versao');
  assert.ok(diagnosticarProjeto(novo).alteracoes.some(a => a.grupo === 'Conquistas' && a.tipo === 'Novo'));
  const revisado = alterarGeral(novo, 'catalogo', { versao: '1.0.1' });
  assert.doesNotThrow(() => prepararContribuicao(revisado));
  const removido = alterarGeral(revisado, 'ficha', { conquistas: [novo.rascunho.guia.ficha.conquistas[1]] });
  assert.equal(diagnosticarProjeto(removido).publicacao.codigo, 'identidade_alterada');
  assert.throws(() => prepararContribuicao(removido));
  assert.equal(p.original.catalogo.versao, '1.0.0');
});

test('retira o envelope do Pages e exige revisão independente do mapa', () => {
  const p = farol();
  const { guia, catalogo } = p.rascunho;
  const base = { id: catalogo.id, versao_esquema: 2, versao: '1.0.0' };
  const pacote = importarGuia(JSON.stringify({ ...guia, ...base }), '1.0.0.json');
  const comCatalogo = adicionarCatalogo(pacote, { ...catalogo, mapa: { formato: 2, versao: '2.0.0' } }, 'entrada.json');
  assert.throws(() => prepararContribuicao(comCatalogo));
  const mapa = { identificador: 'serra', titulo: 'Serra', camadas: [{ identificador: 'itens', titulo: 'Itens' }],
    regioes: [{ identificador: 'casa', titulo: 'Casa', imagem: guia.ficha.capturas[0].imagem, largura: 32, altura: 32, marcadores: [] }] };
  const completo = adicionarMapa(comCatalogo, JSON.stringify({ ...base, versao: '2.0.0', mapa }), 'mapa.json');
  const saida = prepararContribuicao(completo);
  assert.deepEqual(JSON.parse(saida.guia), guia);
  assert.deepEqual(JSON.parse(saida.mapa), { mapa });
  const alterado = { ...completo, rascunho: { ...completo.rascunho,
    mapa: { ...completo.rascunho.mapa, mapa: { ...mapa, titulo: 'Casa da guarda' } } } };
  assert.equal(diagnosticarProjeto(alterado).publicacao.caminho, '/catalogo/mapa/versao');
  const revisado = prepararContribuicao(alterarRevisaoDoMapa(alterado, '2.0.1'));
  assert.equal(JSON.parse(revisado.catalogo).versao, '1.0.0');
  assert.equal(JSON.parse(revisado.catalogo).mapa.versao, '2.0.1');
});

test('inclui uma imagem usada duas vezes, omite a livre e recusa destinos ausentes ou em conflito', () => {
  const { projeto, local } = incluirImagem(farol(), png);
  const livre = incluirImagem(projeto, png).projeto;
  const associado = alterarGeral(alterarGeral(livre, 'ficha', { capa: local.referencia }), 'resumo', { imagem: local.referencia });
  assert.throws(() => prepararContribuicao(associado));
  assert.equal(JSON.parse(prepararExportacao(associado).guia).ficha.capa, '');
  const pronto = prepararImagem(associado, local);
  const pacote = prepararContribuicao(pronto);
  const alvo = destino(pronto, local);
  assert.equal(pacote.midias.length, 1);
  assert.equal(pacote.midias[0].dados, png.dados);
  assert.equal(JSON.parse(pacote.guia).ficha.capa, alvo.url);
  assert.equal(JSON.parse(pacote.catalogo).ficha.imagem, alvo.url);
  assert.ok(pacote.relatorio.includes(alvo.caminho));
  assert.throws(() => prepararContribuicao(alterarGeral(pronto, 'ficha', { arte: alvo.url })));
  assert.throws(() => prepararContribuicao(alterarGeral(pronto, 'ficha', { arte: alvo.url + '?versao=2' })));
  assert.throws(() => prepararContribuicao({ ...pronto, biblioteca: [] }));
  assert.throws(() => prepararContribuicao(alterarGeral(pronto, 'ficha', { extra: local.referencia })));
});

test('bloqueia endereços temporários, dados incorporados e URLs novas sem confirmação', () => {
  const p = farol();
  for (const ref of ['file:///C:/imagem.png', 'C:\\pasta\\imagem.png', 'blob:teste', 'data:image/png;base64,AAAA', png.dados]) {
    assert.throws(() => prepararContribuicao(alterarGeral(p, 'ficha', { futuro: { imagem: ref } })));
  }
  const novo = { ...p, urlsConfirmadas: [] };
  const erro = diagnosticarProjeto(novo).diagnosticos.find(d => d.confirmarUrl);
  assert.equal(destinoDoDiagnostico(erro), 'publicacao');
  assert.throws(() => prepararContribuicao(novo));
  assert.throws(() => prepararContribuicao(alterarGeral(p, 'ficha', { futuro: 'a'.repeat(1024 * 1024) })));
});

test('a comparação de passos sem ID usa a posição e a revisão continua obrigatória após reordenar', () => {
  const p = farol();
  const capitulo = p.rascunho.guia.ficha.capitulos[0];
  const primeiro = { ...capitulo.passos[0] };
  delete primeiro.id;
  const segundo = { ...primeiro, titulo: 'Volte à casa' };
  const base = importar(alterarGeral(p, 'ficha', {
    capitulos: [{ ...capitulo, passos: [primeiro, segundo] }],
    conquistas: [{ ...p.rascunho.guia.ficha.conquistas[0], passos: undefined }],
  }));
  const atual = alterarGeral(base, 'ficha', { capitulos: [{ ...capitulo, passos: [segundo, primeiro] }] });
  const resultado = diagnosticarProjeto(atual);
  assert.deepEqual(resultado.alteracoes.filter(a => a.grupo === 'Etapas').map(a => a.tipo), ['Alterado', 'Alterado']);
  assert.equal(resultado.publicacao.caminho, '/catalogo/versao');
  assert.throws(() => prepararContribuicao(atual));
  const saida = prepararContribuicao(alterarGeral(atual, 'catalogo', { versao: '1.0.1' }));
  assert.deepEqual(JSON.parse(saida.guia).ficha.capitulos[0].passos, [segundo, primeiro]);
});

test('mapa e catálogo aceitam 4 MiB exatos e recusam mais um byte', () => {
  const p = farol();
  const { catalogo } = p.rascunho;
  const entrada = { ...catalogo, extra: '' };
  const mapa = { mapa: { identificador: 'serra', titulo: 'Serra', camadas: [{ identificador: 'itens', titulo: 'Itens' }],
    regioes: [{ identificador: 'casa', titulo: 'Casa', imagem: p.rascunho.guia.ficha.capturas[0].imagem, largura: 32, altura: 32, marcadores: [] }] }, extra: '' };
  const limite = 4 * 1024 * 1024;
  const preencher = pacote => 'a'.repeat(limite - Buffer.byteLength(serializarConteudoOficial(pacote)));
  const extra = preencher({ versao_esquema: 1, guias: [entrada] });
  const comEntrada = extra => ({ ...p, rascunho: { ...p.rascunho, catalogo: { ...entrada, extra } } });
  assert.equal(diagnosticarProjeto(comEntrada(extra)).estado, 'publicavel');
  assert.throws(() => prepararContribuicao(comEntrada(extra + 'a')));
  const versao = '1.0.0';
  const comMapa = extra => ({ ...p, rascunho: { ...p.rascunho, mapa: { ...mapa, extra },
    catalogo: { ...catalogo, mapa: { formato: 2, versao } } } });
  const conteudo = preencher(empacotarConteudoOficial(mapa, catalogo.id, versao));
  assert.equal(diagnosticarProjeto(comMapa(conteudo)).estado, 'publicavel');
  assert.throws(() => prepararContribuicao(comMapa(conteudo + 'a')));
});

test('o limite de download inclui caracteres multibyte, envelope e quebra de linha', () => {
  const p = farol();
  const fonte = p.rascunho.guia;
  const envelope = { ...fonte, extra: '', versao_esquema: 2, id: p.rascunho.catalogo.id, versao: '1.0.0' };
  const espaco = 1024 * 1024 - Buffer.byteLength(JSON.stringify(envelope) + '\n');
  const extra = 'á'.repeat(Math.floor(espaco / 2)) + 'a'.repeat(espaco % 2);
  const comExtra = valor => ({ ...p, rascunho: { ...p.rascunho, guia: { ...fonte, extra: valor } } });
  assert.equal(diagnosticarProjeto(comExtra(extra)).estado, 'publicavel');
  assert.throws(() => prepararContribuicao(comExtra(extra + 'a')));
});
