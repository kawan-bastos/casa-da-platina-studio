import { useMemo, useState } from 'react';
import { fichaDe, objetoOuVazio, texto } from '../editorial/editores.ts';
import { lerInformacoes, secoesInformacoes, type LoteInformacoes } from '../editorial/intercambio-informacoes.ts';
import { aplicarInformacoes, permiteAtualizar, revisarInformacoes, type Proposta, type Revisao, type SelecaoInformacoes } from '../editorial/lote-informacoes.ts';
import { mover } from '../editorial/preparacao.ts';
import { diagnosticoDaGaleria } from '../editorial/referencias.ts';
import { projetarMidias } from '../editorial/biblioteca.ts';
import { diagnosticarProjeto } from '../editorial/validacao.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import type { Json } from '../editorial/json.ts';
import { usarMidias } from './imagem.tsx';
import { ImportarJson, Pagina } from './intercambio.tsx';
import { BotoesDeOrdem } from './ordenacao.tsx';

function exibir(valor: Json | undefined) {
  if (valor === undefined) return 'Ausente';
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'boolean') return valor ? 'Sim' : 'Não';
  return JSON.stringify(valor, null, 2);
}

function pendencias(revisao: Revisao, selecao: SelecaoInformacoes) {
  try {
    const projeto = aplicarInformacoes(revisao.base, revisao, selecao);
    const ficha = fichaDe(projetarMidias(projeto));
    const capturas = Array.isArray(ficha.capturas) ? ficha.capturas : [];
    const galeria = diagnosticoDaGaleria(capturas, ficha.justificativaDasCapturas);
    const diagnosticos = diagnosticarProjeto(projeto).diagnosticos.filter(d => d.nivel !== 'Informação');
    return { projeto, capturas: capturas.length, galeria, diagnosticos };
  } catch (erro) {
    return { erro: mensagemDeErro(erro) };
  }
}

function Revisar({ inicial, lote, fechar, voltar }: {
  inicial: Revisao; lote: LoteInformacoes; fechar: () => void; voltar: () => void;
}) {
  const { projeto, executar, ocupado } = usarMidias();
  const [propostas, ordenar] = useState(inicial.propostas);
  const [selecao, selecionar] = useState<SelecaoInformacoes>(new Map());
  const resultado = useMemo(() => pendencias({ ...inicial, propostas }, selecao), [inicial, propostas, selecao]);
  const escolhidas = propostas.filter(item => selecao.has(item.id));
  const capturas = propostas.filter(item => item.campo.caminho === 'ficha.capturas');
  const curadoria = escolhidas.filter(item => item.campo.curadoria);
  const atualizacoes = escolhidas.filter(item => item.atual !== undefined || selecao.get(item.id) !== undefined);
  const mudou = projeto !== inicial.base;
  function marcar(itens: Proposta[], incluir: boolean) {
    const nova = new Map(selecao);
    for (const item of itens) {
      if (!incluir) nova.delete(item.id);
      else if (!item.bloqueio && !nova.has(item.id)) nova.set(item.id, undefined);
    }
    selecionar(nova);
  }

  function selecionarDestino(destino: string) {
    const nova: SelecaoInformacoes = new Map();
    for (const item of propostas) {
      if (item.campo.caminho.startsWith(destino) && !item.bloqueio && !item.campo.curadoria) nova.set(item.id, undefined);
    }
    selecionar(nova);
  }

  function linha(item: Proposta) {
    const { campo, id, existentes, valor, bloqueio, aviso } = item;
    const alvo = selecao.get(id);
    const atual = alvo === undefined ? item.atual : existentes[alvo];
    const ativo = selecao.has(id);
    const captura = capturas.indexOf(item);
    return <div className="bloco-campos" key={id}>
      <label className="check"><input type="checkbox" disabled={!!bloqueio} checked={ativo}
        onChange={e => marcar([item], e.currentTarget.checked)} />
        {campo.rotulo} {objetoOuVazio(valor).grupo === 'acompanhamento' && '· Acompanhamento'}
        {campo.curadoria && '· Curadoria'} · {atual === undefined ? 'Novo' : 'Existente'}
      </label>
      {permiteAtualizar(item) && existentes.length > 0 && <label>Destino
        <select disabled={!ativo} value={alvo ?? ''} onChange={e =>
          selecionar(new Map(selecao).set(id, e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value)))}>
          <option value="">Acrescentar ao final</option>
          {existentes.map((v, i) => <option key={i} value={i}>Atualizar {i + 1} · {texto(objetoOuVazio(v).titulo) || exibir(v).slice(0, 80)}</option>)}
        </select>
      </label>}
      <div className="comparacao-lote">
        {atual !== undefined && <div><small>Atual</small><p>{exibir(atual)}</p></div>}
        <div><small>Proposta</small><p>{exibir(valor)}</p></div>
      </div>
      {aviso && <small>{aviso}</small>}
      {bloqueio && <small className="texto-erro">{bloqueio}</small>}
      {captura >= 0 && <div className="acoes-lista"><BotoesDeOrdem indice={captura} total={capturas.length}
        mover={(de, para) => ordenar(mover(propostas, propostas.indexOf(capturas[de]), propostas.indexOf(capturas[para])))} /></div>}
    </div>;
  }

  return <div className="lote-roteiro lote-informacoes">
    <strong>{texto(lote.jogo.titulo) || texto(projeto.rascunho.catalogo?.titulo)} · {texto(lote.jogo.id)}</strong>
    {inicial.avisos.map(aviso => <p key={aviso}>{aviso}</p>)}
    <p>Selecione os campos que deseja aplicar. As imagens válidas do catálogo têm prioridade sobre as da ficha.</p>
    <div className="acoes-lista">
      <button className="botao" onClick={() => marcar(propostas.filter(i => !i.campo.curadoria), true)}>Selecionar elegíveis</button>
      {['catalogo.', 'ficha.', 'ficha.preparacao.'].map(destino => propostas.some(i => i.campo.caminho.startsWith(destino)) &&
        <button className="botao" key={destino} onClick={() => selecionarDestino(destino)}>
          {destino === 'catalogo.' ? 'Só catálogo' : destino === 'ficha.' ? 'Só ficha' : 'Só preparação'}
        </button>)}
      <button className="botao" onClick={() => marcar(propostas, false)}>Limpar seleção</button>
    </div>
    {secoesInformacoes.map(secao => {
      const grupo = propostas.filter(i => i.campo.secao === secao);
      if (!grupo.length) return null;
      const elegiveis = grupo.filter(i => !i.bloqueio && !i.campo.curadoria);
      return <details key={secao} open>
        <summary>{secao} · {grupo.filter(i => selecao.has(i.id)).length} de {grupo.length}</summary>
        {elegiveis.length > 1 && <div className="acoes-lista">
          <button className="botao" onClick={() => marcar(elegiveis, true)}>Selecionar grupo</button>
          <button className="botao" onClick={() => marcar(grupo, false)}>Limpar grupo</button>
        </div>}
        {secao === 'Galeria' && <small>A ordem selecionada ocupa as posições das capturas escolhidas e as novas posições. As demais são preservadas.</small>}
        <Pagina lista={grupo} render={linha} />
      </details>;
    })}
    {resultado.projeto && <>
      <p>Galeria após a seleção · {resultado.capturas} capturas. Mínimo de quatro, com justificativa de quatro a seis. Meta de sete.</p>
      {resultado.galeria && <small className="texto-erro">{resultado.galeria.mensagem}</small>}
      <details>
        <summary>Pendências do projeto após a seleção · {resultado.diagnosticos.length}</summary>
        <Pagina lista={resultado.diagnosticos} render={d => <p key={d.caminho + d.mensagem}>{d.nivel} · {d.caminho} {d.mensagem}</p>} />
      </details>
    </>}
    {resultado.erro && <p className="texto-erro" role="alert">{resultado.erro}</p>}
    {escolhidas.length > 0 && resultado.projeto === inicial.base && <small>A seleção já corresponde ao projeto.</small>}
    {mudou && <p className="texto-erro">O projeto mudou. Volte e analise o JSON novamente.</p>}
    <div className="acoes-dialogo">
      <button className="botao" onClick={voltar}>Voltar</button>
      <button className="botao principal" disabled={!escolhidas.length || ocupado || mudou || !resultado.projeto || resultado.projeto === inicial.base}
        onClick={() => executar(async () => {
          const novo = aplicarInformacoes(projeto, { ...inicial, propostas }, selecao);
          fechar();
          return novo;
        })}>
        Confirmar {escolhidas.length} alterações{atualizacoes.length > 0 && ' · ' + atualizacoes.length + ' atualizações'}
        {curadoria.length > 0 && ' · ' + curadoria.map(i => i.campo.rotulo).join(' e ')}
      </button>
    </div>
  </div>;
}

export default function ImportarInformacoes({ fechar }: { fechar: () => void }) {
  const { projeto } = usarMidias();
  return <ImportarJson tipo="informações" fechar={fechar}
    ler={json => {
      const lote = lerInformacoes(json);
      return { lote, inicial: revisarInformacoes(projeto, lote) };
    }}
    revisarLote={(dados, voltar) => <Revisar {...dados} voltar={voltar} fechar={fechar} />} />;
}
