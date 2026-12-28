import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirProjeto, criarProjeto, importarGuia, serializarProjeto } from '../src/editorial/projeto.ts';
import { destino, incluirImagem, incluirUrl, indexarMidias, pendenciasDeMidia, prepararImagem, removerMidia } from '../src/editorial/biblioteca.ts';
import { alterarGeral, guardarRegistro, listarConquistas } from '../src/editorial/editores.ts';
import { prepararExportacao } from '../src/editorial/intercambio.ts';
import { chaveDaCaptura, diagnosticoDaGaleria, enderecoDeFonte, lerYoutube, repeticoes } from '../src/editorial/referencias.ts';
import { alterarPasso } from '../src/editorial/roteiro.ts';
import { SessaoDeProjeto } from '../src/editorial/sessao.ts';
import { excedeDimensoes } from '../src/editorial/dimensoes-imagem.ts';

const png = {
  nome: 'Capa.png',
  dados: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
};
const url = 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/42/capa.jpg?t=123';

test('recusa dimensões excessivas antes de decodificar, inclusive em projetos externos', () => {
  const p = criarProjeto('jogo', 'Jogo');
  const numero = n => Buffer.from(n.toString(16).padStart(8, '0'), 'hex');
  const caixa = (tipo, dados) => Buffer.concat([numero(dados.length + 8), Buffer.from(tipo), dados]);
  for (const largura of [8000, 8001]) {
    const dimensoes = Buffer.concat([numero(largura), numero(5000)]);
    const original = Buffer.from(png.dados, 'base64');
    dimensoes.copy(original, 16);
    const imagem = { nome: 'teste.png', dados: original.toString('base64') };
    const jpeg = Buffer.concat([Buffer.from('ffd8ffe000040000ffc20008081388', 'hex'), numero(largura).subarray(2), Buffer.from([3])]);
    const webp = Buffer.alloc(30);
    webp.write('VP8X', 12);
    webp.writeUIntLE(largura - 1, 24, 3);
    webp.writeUIntLE(4999, 27, 3);
    const avif = caixa('meta', Buffer.concat([numero(0), caixa('iprp', caixa('ipco', caixa('ispe', Buffer.concat([numero(0), dimensoes]))))]));
    for (const [tipo, bytes] of Object.entries({ jpeg, webp, avif })) {
      assert.equal(excedeDimensoes(bytes.toString('latin1'), tipo), largura > 8000);
    }
    if (largura === 8000) {
      assert.equal(incluirImagem(p, imagem).local.dados, imagem.dados);
    } else {
      assert.throws(() => incluirImagem(p, imagem), /40 megapixels/);
      const biblioteca = [{ ...imagem, referencia: 'studio:' + 'a'.repeat(32) }];
      assert.throws(() => abrirProjeto(serializarProjeto({ ...p, biblioteca })), /biblioteca/);
    }
  }
});

test('um WebP truncado com cabeçalho reconhecido é recusado na importação e na reabertura', () => {
  const p = criarProjeto('jogo', 'Jogo');
  const arquivo = { nome: 'capa.webp', dados: btoa('RIFF\x20\x00\x00\x00WEBP') };
  assert.throws(() => incluirImagem(p, arquivo), /imagem/);
  const projeto = { ...p, biblioteca: [{ ...arquivo, referencia: 'studio:' + 'a'.repeat(32) }] };
  assert.throws(() => abrirProjeto(serializarProjeto(projeto)), /biblioteca/);
});

test('preserva os bytes no projeto, protege usos e prepara o destino sem alterar o rascunho', () => {
  const { projeto, local } = incluirImagem(criarProjeto('jogo', 'Jogo'), png);
  const outra = incluirImagem(projeto, png);
  assert.notEqual(destino(projeto, local).caminho, destino(projeto, outra.local).caminho);
  const associado = alterarGeral(projeto, 'ficha', { capa: local.referencia, futuro: [local.referencia, null] });
  const aberto = abrirProjeto(serializarProjeto(associado));
  assert.equal(aberto.biblioteca[0].dados, png.dados);
  assert.equal(indexarMidias(aberto)[0].usos.length, 2);
  assert.throws(() => removerMidia(aberto, local.referencia), /vínculos/);
  assert.match(pendenciasDeMidia(aberto).join(' '), /vazio/);
  assert.equal(JSON.parse(prepararExportacao(aberto).guia).ficha.capa, '');
  const pronto = prepararImagem(aberto, aberto.biblioteca[0]);
  const saida = prepararExportacao(pronto);
  assert.equal(JSON.parse(saida.guia).ficha.capa, destino(pronto, local).url);
  assert.deepEqual(JSON.parse(saida.guia).ficha.futuro, [local.referencia, null]);
  assert.equal(pronto.rascunho.guia.ficha.capa, local.referencia);
  assert.ok(!saida.guia.includes(png.dados));
  assert.ok(!saida.catalogo.includes(png.dados));
  const renomeado = alterarGeral(pronto, 'catalogo', { id: 'outro' });
  assert.equal(JSON.parse(prepararExportacao(renomeado).guia).ficha.capa, '');
  assert.throws(() => incluirUrl(pronto, destino(pronto, local).url), /destino local/);
});

test('rejeita dados corrompidos, nomes inseguros e registros duplicados', () => {
  const p = criarProjeto('jogo', 'Jogo');
  for (const arquivo of [{ ...png, nome: '../capa.png' }, { ...png, nome: 'capa.jpg' }, { ...png, dados: 'AAAA' }]) {
    assert.throws(() => incluirImagem(p, arquivo), /imagem/);
  }
  const { local } = incluirImagem(p, png);
  assert.throws(() => abrirProjeto(serializarProjeto({ ...p, biblioteca: [local, local] })), /biblioteca/);
  assert.throws(() => abrirProjeto(serializarProjeto({ ...p, biblioteca: [{ ...local, dados: '' }] })), /biblioteca/);
  assert.deepEqual(abrirProjeto(serializarProjeto(p)), p);
});

test('a recuperação e a sessão conservam a imagem após desfazer, refazer e remover', async () => {
  const p = criarProjeto('jogo', 'Jogo');
  const { local, projeto } = incluirImagem(p, png);
  let recuperacao;
  const sessao = new SessaoDeProjeto('teste', p, null, false, {
    gravarRecuperacao: async ({ texto }) => { recuperacao = texto; },
    gravarProjeto: async () => null,
  });
  sessao.alterar(alterarGeral(projeto, 'resumo', { imagem: local.referencia }));
  await sessao.salvar('automatico');
  sessao.desfazer();
  assert.deepEqual(sessao.ler().projeto, p);
  sessao.refazer();
  const salvo = abrirProjeto(recuperacao);
  assert.deepEqual(sessao.ler().projeto, salvo);
  const livre = alterarGeral(salvo, 'resumo', { imagem: undefined });
  sessao.alterar(removerMidia(livre, local.referencia));
  sessao.desfazer();
  sessao.suspender(true);
  assert.equal(sessao.ler().projeto.biblioteca[0].dados, png.dados);
});

test('indexa catálogo, ficha, galeria, conquistas, roteiro, mapa e extensões, sem carregar URLs', () => {
  const guia = { ficha: { capa: url, arte: url, capturas: [{ imagem: url }], conquistas: [{ icone: url }],
    capitulos: [{ passos: [{ foto: { imagem: url }, video: { video: 'ABCdef123_-', titulo: 'Vídeo', canal: 'Canal', inicio: 0 } }] }],
    extra: { recurso: url } } };
  const p = importarGuia(JSON.stringify(guia), 'guia-jogo.json');
  const projeto = { ...p, rascunho: { ...p.rascunho, catalogo: { ficha: { imagem: url, arte: url } },
    mapa: { mapa: { camadas: [{ icone: url }], regioes: [{ imagem: url, marcadores: [{ icone: url }] }, { imagem: '', terreno: {} }] } } } };
  const indice = indexarMidias(projeto);
  assert.equal(indice.find(m => m.referencia === url).usos.length, 11);
  assert.ok(indice.find(m => m.referencia === url).importada);
  assert.ok(indice.some(m => m.video && !m.invalida));
  assert.ok(!indice.some(m => m.referencia === ''));
  assert.deepEqual(JSON.parse(prepararExportacao(projeto).guia), guia);
  assert.throws(() => removerMidia(incluirUrl(projeto, url), url), /vínculos/);
});

test('mantém as chaves Steam, a descrição e os campos futuros ao associar ícone e foto', () => {
  const ficha = {
    edicoes: [{ id: 'pc', plataforma: 'steam', steam: { conquistas: { meta: 'MetaSteam' } } }],
    conquistas: [{ id: 'meta', titulo: 'Meta', descricao: 'Original', capitulo: 'cap' }],
    capitulos: [{ id: 'cap', passos: [{ titulo: 'Etapa', futuro: true, foto: { imagem: url, descricao: 'Cena', extra: 1 } }] }],
  };
  const p = importarGuia(JSON.stringify({ ficha }), 'guia-jogo.json');
  const { projeto, local } = incluirImagem(p, png);
  const meta = projeto.rascunho.guia.ficha.conquistas[0];
  const editado = guardarRegistro(projeto, 'conquistas', meta, { icone: local.referencia });
  const cap = editado.rascunho.guia.ficha.capitulos[0];
  const passo = cap.passos[0];
  const final = alterarPasso(editado, cap, passo, { foto: { ...passo.foto, imagem: local.referencia } });
  const atual = final.rascunho.guia.ficha;
  assert.deepEqual(atual.edicoes, ficha.edicoes);
  assert.deepEqual(atual.conquistas[0], { ...meta, icone: local.referencia });
  assert.equal(atual.capitulos[0].passos[0].foto.extra, 1);
  assert.equal(atual.capitulos[0].passos[0].futuro, true);
  assert.equal(listarConquistas(atual, {}, new Set([local.referencia]))[0].problema, undefined);
});

test('aplica a política de imagens e preserva referências inválidas importadas', () => {
  const p = criarProjeto('jogo', 'Jogo');
  for (const endereco of [url, 'https://m.exophase.com/psn/awards/capa.png', 'https://kawan-bastos.github.io/casa-da-platina/midias/jogo/capa.avif']) {
    assert.equal(incluirUrl(p, endereco).biblioteca[0].referencia, endereco);
  }
  for (const ref of ['file:///C:/imagem.png', 'https://example.org/a.png', 'https://m.exophase.com/steam/awards/a.svg']) {
    assert.throws(() => incluirUrl(p, ref));
    const projeto = importarGuia(JSON.stringify({ ficha: { capa: ref } }), 'guia-jogo.json');
    assert.equal(indexarMidias(projeto)[0].invalida, true);
    assert.equal(JSON.parse(prepararExportacao(projeto).guia).ficha.capa, ref);
  }
});

test('consulta o contrato para quantidades e distingue repetições com resolução e consulta diferentes', () => {
  const fotos = Array.from({ length: 7 }, (_, i) => ({ imagem: url.replace('capa', 'cena' + i), descricao: 'Cena' }));
  assert.equal(diagnosticoDaGaleria(fotos.slice(0, 3), 'Motivo').caminho, '/ficha/capturas');
  assert.equal(diagnosticoDaGaleria(fotos.slice(0, 6)).caminho, '/ficha/justificativaDasCapturas');
  assert.equal(diagnosticoDaGaleria(fotos.slice(0, 4), 'Motivo'), undefined);
  assert.equal(diagnosticoDaGaleria(fotos), undefined);
  fotos[1].imagem = fotos[0].imagem.replace('.jpg?t=123', '.1920x1080.jpg?t=456');
  assert.deepEqual([...repeticoes(fotos, chaveDaCaptura)], [0, 1]);
  assert.equal(diagnosticoDaGaleria(fotos).caminho, '/ficha/capturas/1/imagem');
});

test('extrai somente ID e tempos de URLs do YouTube', () => {
  const video = 'ABCdef123_-';
  assert.deepEqual(lerYoutube('https://youtu.be/' + video + '?t=1m30s'), { video, inicio: 90, fim: undefined });
  assert.deepEqual(lerYoutube('https://www.youtube.com/watch?v=' + video + '&start=5&end=12'), { video, inicio: 5, fim: 12 });
  assert.throws(() => lerYoutube('https://youtube.com.exemplo.org/watch?v=' + video));
  assert.throws(() => lerYoutube('https://youtu.be/' + video + '?start=7&end=7'));
});

test('mantém fontes iguais em grupos diferentes e separa créditos das notas privadas', () => {
  const fontes = [{ endereco: 'https://example.org', grupo: 'jogo', titulo: 'Jogo' },
    { endereco: 'https://example.org/', grupo: 'roteiro', titulo: 'Roteiro', extra: true }];
  assert.deepEqual([...repeticoes(fontes, f => enderecoDeFonte(f.endereco))], [0, 1]);
  assert.equal(enderecoDeFonte('http://example.org'), undefined);
  assert.equal(enderecoDeFonte('https://127.0.0.1/'), undefined);
  const p = alterarGeral(criarProjeto('jogo', 'Jogo'), 'ficha', {
    fontes, creditosDeMidia: ['Crédito informado'], validacao: { fontes: 'Comparadas', jogo: 'Conferido' },
  });
  const projeto = abrirProjeto(serializarProjeto({ ...p, conferencia: { autorizacao: 'Pendente' } }));
  const saida = JSON.parse(prepararExportacao(projeto).guia);
  assert.deepEqual(saida, p.rascunho.guia);
  assert.equal(projeto.conferencia.autorizacao, 'Pendente');
})
