import assert from 'node:assert/strict';
import test from 'node:test';
import { abrirProjeto, criarProjeto } from '../src/editorial/projeto.ts';
import { SessaoDeProjeto, PAUSA_AUTOSAVE, INTERVALO_MAXIMO_AUTOSAVE } from '../src/editorial/sessao.ts';

const caminho = 'guia.platina-studio';
const uuid = '01234567-89ab-4def-8123-456789abcdef';
const novo = (titulo = 'Teste') => criarProjeto('teste', titulo);
const concluida = { caminho, aviso: null };
const adiar = () => Promise.withResolvers();

test('o histórico mantém as últimas 100 alterações e descarta o refazer após nova edição', () => {
  const sessao = new SessaoDeProjeto(uuid, novo('0'), null, false);
  for (let i = 1; i <= 105; i++) sessao.alterar(novo(String(i)));
  for (let i = 0; i < 100; i++) sessao.desfazer();
  assert.equal(sessao.ler().projeto.rascunho.catalogo.titulo, '5');
  assert.equal(sessao.podeDesfazer, false);
  assert.equal(sessao.podeRefazer, true);
  sessao.alterar(novo('Nova ramificação'));
  assert.equal(sessao.podeRefazer, false);
});

function montar(t, { destino = caminho, recuperado = false, gravarRecuperacao, gravarProjeto } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const copias = [];
  const arquivos = [];
  const sessao = new SessaoDeProjeto(uuid, novo(), destino, recuperado, {
    gravarRecuperacao: async (dados) => {
      copias.push(dados);
      await gravarRecuperacao?.(dados);
    },
    gravarProjeto: async (dados) => {
      arquivos.push(dados);
      return gravarProjeto ? gravarProjeto(dados) : concluida;
    },
  });
  const avancar = async (ms = PAUSA_AUTOSAVE) => {
    t.mock.timers.tick(ms);
    await sessao.esperarGravacoes();
  };
  return { sessao, avancar, arquivos, copias };
}

test('detecta edições, aplica debounce e deixa o projeto limpo sem gravar', async (t) => {
  const { sessao, avancar, arquivos, copias } = montar(t);
  const original = sessao.ler().projeto;
  sessao.alterar(original);
  await avancar(PAUSA_AUTOSAVE * 2);
  assert.equal(arquivos.length, 0);
  sessao.alterar(novo('Intermediária'));
  await avancar(PAUSA_AUTOSAVE - 1);
  sessao.alterar(novo('Final'));
  await avancar(PAUSA_AUTOSAVE - 1);
  assert.equal(copias.length, 0);
  assert.equal(sessao.semProtecao, true);
  await avancar(1);
  assert.equal(sessao.semProtecao, false);
  assert.equal(copias.length, 1);
  assert.equal(arquivos.length, 1);
  assert.equal(arquivos[0].automatico, true);
  assert.equal(arquivos[0].texto, copias[0].texto);
  assert.equal(abrirProjeto(arquivos[0].texto).rascunho.catalogo.titulo, 'Final');
  assert.equal(abrirProjeto(arquivos[0].texto).rascunho.catalogo.versao, '1.0.0');
  await avancar(PAUSA_AUTOSAVE * 2);
  assert.equal(arquivos.length, 1);
});

test('a digitação contínua tem uma tentativa até o intervalo máximo', async (t) => {
  const { sessao, avancar, arquivos } = montar(t);
  for (let ms = 0; ms < INTERVALO_MAXIMO_AUTOSAVE; ms += 1_000) {
    sessao.alterar(novo('Revisão ' + ms));
    await avancar(1_000);
  }
  assert.equal(arquivos.length, 1);
  assert.equal(arquivos[0].titulo, 'Revisão 7000');
});

test('serializa salvamento automático e manual e conserva edições feitas durante a primeira escrita', async (t) => {
  const iniciou = adiar();
  const liberar = adiar();
  const { sessao, arquivos, copias } = montar(t, {
    gravarProjeto: async (dados) => {
      if (dados.titulo === 'Primeira') {
        iniciou.resolve();
        await liberar.promise;
      }
      return concluida;
    },
  });
  sessao.alterar(novo('Primeira'));
  t.mock.timers.tick(PAUSA_AUTOSAVE);
  await iniciou.promise;
  assert.equal(sessao.ler().gravando, true);
  sessao.alterar(novo('Mais recente'));
  assert.equal(sessao.semProtecao, true);
  const manual = sessao.salvar('manual');
  assert.equal(arquivos.length, 1);
  liberar.resolve();
  await manual;
  assert.deepEqual(arquivos.map(({ titulo }) => titulo), ['Primeira', 'Mais recente']);
  assert.deepEqual(copias.map(({ titulo }) => titulo), ['Primeira', 'Mais recente']);
  assert.equal(sessao.ler().projeto.rascunho.catalogo.titulo, 'Mais recente');
  assert.equal(sessao.semProtecao, false);
});

test('mantém a revisão recuperável se escrever o arquivo falhar e permite tentar novamente', async (t) => {
  let falhar = true;
  const { sessao, avancar, arquivos, copias } = montar(t, {
    gravarProjeto: () => {
      if (falhar) throw new Error('Arquivo em uso');
      return concluida;
    },
  });
  sessao.alterar(novo('Alterado'));
  await avancar();
  assert.equal(sessao.ler().erro, 'Arquivo em uso');
  assert.equal(sessao.ler().gravada, 0);
  assert.equal(sessao.semProtecao, false);
  await avancar(INTERVALO_MAXIMO_AUTOSAVE);
  assert.equal(arquivos.length, 1);
  falhar = false;
  await sessao.salvar('automatico');
  assert.equal(arquivos.length, 2);
  assert.equal(copias.length, 1);
  assert.equal(sessao.ler().erro, undefined);
  assert.equal(sessao.ler().gravada, 1);
});

test('protege um rascunho sem abrir diálogo e oferece Salvar como', async (t) => {
  const { sessao, avancar, copias, arquivos } = montar(t, { destino: null });
  await avancar();
  assert.equal(sessao.semProtecao, false);
  assert.equal(copias.length, 1);
  assert.equal(arquivos.length, 0);
  await sessao.salvar('manual');
  await sessao.salvar('como');
  assert.ok(arquivos.every(({ selecionarDestino, automatico }) => selecionarDestino && !automatico));
});

test('o guard de saída espera a fila e só exige decisão para a revisão sem cópia válida', async (t) => {
  const { sessao, avancar, copias, arquivos } = montar(t, { destino: null, recuperado: true });
  assert.equal(sessao.semProtecao, false);
  sessao.alterar(novo('Edição nova'));
  sessao.suspender(true);
  await sessao.esperarGravacoes();
  await avancar(INTERVALO_MAXIMO_AUTOSAVE);
  assert.equal(sessao.semProtecao, true);
  assert.equal(copias.length, 0);
  assert.equal(arquivos.length, 0);
  sessao.suspender(false);
  await avancar();
  assert.equal(sessao.semProtecao, false);
});

test('falha da cópia mantém a saída protegida pelo guard e ainda permite salvar manualmente', async (t) => {
  const { sessao, avancar, arquivos } = montar(t, {
    destino: null, gravarRecuperacao: () => { throw new Error('Sem espaço no disco local'); },
  });
  await avancar();
  assert.equal(sessao.semProtecao, true);
  assert.match(sessao.ler().erro, /Sem espaço/);
  assert.equal(arquivos.length, 0);
  await sessao.salvar('manual');
  assert.equal(sessao.semProtecao, false);
  assert.equal(arquivos.length, 1);
});

test('cancelar o diálogo de Salvar como mantém o vínculo anterior', async (t) => {
  const { sessao, arquivos } = montar(t, { gravarProjeto: () => null });
  assert.equal(await sessao.salvar('como'), null);
  assert.equal(sessao.ler().caminho, caminho);
  assert.equal(sessao.ler().erro, undefined);
  assert.equal(arquivos[0].selecionarDestino, true);
});
