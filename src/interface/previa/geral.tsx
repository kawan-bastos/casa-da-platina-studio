import { useMemo, useState } from 'react';
import { aplica, ids, objetoOuVazio, texto } from '../../editorial/editores.ts';
import { id, titulo, type Registro } from '../../editorial/previa.ts';
import { enderecoDeFonte } from '../../editorial/referencias.ts';
import { chave } from '../../editorial/roteiro.ts';
import { Foto, LinkRoteiro, Pagina, Paragrafos, Pendencia, usarPrevia } from './comum.tsx';
import { Progresso } from './conquistas.tsx';

function intervalo(valor: Registro[string], limite: number) {
  const { minimo, maximo } = objetoOuVazio(valor);
  if (typeof minimo !== 'number' || minimo <= 0 || minimo > limite) return 'Pendente';
  if (maximo === undefined || maximo === minimo) return String(minimo);
  return typeof maximo === 'number' && maximo >= minimo && maximo <= limite ? minimo + '–' + maximo : 'Inválido';
}

function Galeria() {
  const { p } = usarPrevia();
  const [posicao, escolher] = useState(0);
  const foto = p.capturas[posicao];
  if (!foto) return <Pendencia caminho="/ficha/capturas">Galeria sem capturas.</Pendencia>;
  return <section>
    <Foto key={chave(foto)} foto={foto} />
    {p.capturas.length > 1 && <div className="linha-guia">
      <button className="botao" disabled={!posicao} onClick={() => escolher(posicao - 1)}>Anterior</button>
      <span aria-live="polite">{posicao + 1} de {p.capturas.length}</span>
      <button className="botao" disabled={posicao === p.capturas.length - 1} onClick={() => escolher(posicao + 1)}>Próxima</button>
    </div>}
  </section>;
}

function Fonte({ fonte }: { fonte: Registro }) {
  const { p } = usarPrevia();
  const url = enderecoDeFonte(fonte.endereco);
  return <p>
    {url ? <a href={url} target="_blank" rel="noopener noreferrer">{titulo(fonte)}</a> :
      <Pendencia caminho={p.caminho(fonte)}>{titulo(fonte)} · endereço inválido ou ausente</Pendencia>}
    {texto(fonte.provedor) && ' · ' + texto(fonte.provedor)}
  </p>;
}

export function Geral() {
  const { p, ctx, s } = usarPrevia();
  const estimativas = objetoOuVazio(p.catalogo.estimativas);
  const atual = p.porCapitulo.get(s.atual ?? '');
  const fonte = objetoOuVazio(p.resumo.fonteDaDificuldade);
  const url = enderecoDeFonte(fonte.url);
  const totais = useMemo(() => p.validas.map(e => {
    const metas = p.conquistas.filter(m => aplica(m, e));
    const base = metas.filter(m => !m.expansao && m.id !== e.platina).length;
    const pontos = e.plataforma === 'xbox' && metas.every(m => typeof m.gamerscore === 'number')
      ? metas.reduce((total, m) => total + Number(m.gamerscore), 0) : 0;
    return { e, base, pontos, total: metas.length };
  }), [p]);
  return <div className="visao-guia">
    <div>
      <Galeria />
      <section>
        <h2 data-destino="secao" tabIndex={-1}>Sobre o jogo</h2>
        {texto(p.ficha.descricao).trim() ? texto(p.ficha.descricao).split(/\r?\n(?:[ \t]*\r?\n)+/).map((v, i) =>
          <p key={i}>{v}</p>) : <Pendencia caminho="/ficha/descricao">Descrição pendente.</Pendencia>}
      </section>
      <section>
        <h2>Sobre a platina</h2>
        {ids(p.ficha.sobrePlatina).map((v, i) => <p key={i}>{v}</p>)}
        <Progresso />
        {atual && <LinkRoteiro capitulo={id(atual)} caminho={p.caminho(atual)} />}
        {ctx.expansoes.map(e => <p key={id(e)}>{titulo(e)} · {ctx.grupos.get(id(e))?.length} objetivos nesta edição</p>)}
        {totais.map(({ e, base, pontos, total }) => <p key={id(e)}>
          <strong>{texto(e.rotulo)}</strong> · {base} {e.plataforma === 'playstation' ? 'troféus' : 'conquistas'} no jogo base
          {base < total && ' · ' + total + ' na lista completa'}{pontos > 0 && ' · ' + pontos + ' G'}
        </p>)}
      </section>
      {p.atualizacoes.length > 0 && <section>
        <h2>Histórico de atualizações</h2>
        <Pagina registros={p.atualizacoes} render={r => <div key={chave(r)}>
          <small>{texto(r.data)}</small><Fonte fonte={r} /><p>{texto(r.resumo)}</p>
        </div>} />
      </section>}
    </div>
    <aside>
      <section>
        <h2>Platina</h2>
        <dl>
          <dt>Dificuldade</dt><dd>{intervalo(estimativas.dificuldade, 10)} / 10</dd>
          <dt>Tempo {p.expansoes.length ? '' : '· Jogo base'}</dt><dd>{intervalo(estimativas.tempo, 10000)} h</dd>
          <dt>Perdíveis</dt><dd>{p.catalogo.semPerdiveis === true ? 'Não' : p.catalogo.semPerdiveis === false ? 'Sim' : 'Pendente'}</dd>
        </dl>
        {url && <a href={url} target="_blank" rel="noopener noreferrer">{texto(fonte.nome) || 'Fonte da dificuldade'}</a>}
      </section>
      <section>
        <h2>Informações do jogo</h2>
        <dl>
          <dt>Plataformas</dt><dd>{ids(p.catalogo.plataformas).join(' · ') || 'Pendentes'}</dd>
          {p.informacoes.map(r => <div key={chave(r)}><dt>{titulo(r)}</dt><dd>{texto(r.texto) || 'Informação pendente'}</dd></div>)}
        </dl>
      </section>
      {p.fontes.length > 0 && <details><summary>Fontes</summary>
        <Pagina registros={p.fontes} render={r => <Fonte key={chave(r)} fonte={r} />} />
      </details>}
    </aside>
  </div>;
}

export function Preparacao() {
  const { p, ctx, s, mudar } = usarPrevia();
  const { preparo, blocos, plano } = p;
  const decisoes = blocos.filter(b => b.grupo === undefined);
  const acompanhamento = blocos.filter(b => b.grupo === 'acompanhamento');
  const atual = p.porCapitulo.get(s.atual ?? '');
  function bloco(b: Registro) {
    const caminho = p.caminho(b);
    return <div key={chave(b)}><h4>{titulo(b)}</h4><Paragrafos valor={b.paragrafos} caminho={caminho + '/paragrafos'} /></div>;
  }
  return <>
    <div className="aviso-guia"><strong>O roteiro contém spoilers</strong>
      <p>{texto(preparo.aviso) || <Pendencia caminho="/ficha/preparacao/aviso">Aviso inicial pendente.</Pendencia>}</p>
    </div>
    {ctx.edicao && ctx.metas.length > 0 && <p><strong>{texto(ctx.edicao.rotulo)}</strong> · {ctx.platina
      ? 'Os troféus do jogo base rendem a platina.' + (ctx.expansoes.length ? ' As expansões entram no 100%.' : '')
      : 'O 100% inclui ' + ['o jogo base', ...ctx.expansoes.map(titulo)].join(' e ') + '.'}</p>}
    <div className="grade-preparo">
      {decisoes.length > 0 && <section><h3>Decisões antes de jogar</h3>{decisoes.map(bloco)}</section>}
      <section>
        <h3>Ordem recomendada</h3>
        {!plano.length && preparo.plano === undefined && !p.capitulos.length &&
          <Pendencia caminho="/ficha/preparacao/plano">Ordem recomendada pendente.</Pendencia>}
        <ol>{preparo.plano === undefined ? p.capitulos.slice(0, 3).map(c =>
          <li key={chave(c)}><strong>{titulo(c)}</strong><p>{texto(c.local) || 'Local pendente'}</p></li>) :
          plano.map(b => <li key={chave(b)}>{bloco(b)}</li>)}</ol>
        {!plano.length && preparo.plano !== undefined && <Pendencia caminho="/ficha/preparacao/plano">Plano incompleto.</Pendencia>}
      </section>
    </div>
    {acompanhamento.length > 0 && <details><summary>Como acompanhar no app</summary>
      {acompanhamento.map(bloco)}
    </details>}
    {blocos.some(b => b.grupo !== undefined && b.grupo !== 'acompanhamento') &&
      <Pendencia caminho="/ficha/preparacao/blocos">Grupo de preparação inválido.</Pendencia>}
    <button className="botao principal" onClick={() => mudar({ parte: 'roteiro', capitulo: atual && chave(atual), passo: undefined })}>
      {atual ? 'Retomar roteiro' : 'Começar roteiro'}
    </button>
  </>;
}

export function Fontes() {
  const { p } = usarPrevia();
  const validacao = objetoOuVazio(p.ficha.validacao);
  return <>
    {!p.fontes.length && <Pendencia caminho="/ficha/fontes">Sem fontes cadastradas.</Pendencia>}
    {['conquistas', 'roteiro', 'jogo', ''].map((grupo, i) => {
      const fontes = p.fontes.filter(f => texto(f.grupo) === grupo);
      return fontes.length > 0 && <section key={grupo}>
        <h3>{['Conquistas', 'Roteiro', 'Jogo', 'Outras fontes'][i]}</h3>
        <Pagina registros={fontes} render={r => <Fonte key={chave(r)} fonte={r} />} />
      </section>;
    })}
    {texto(validacao.fontes) && <p>{texto(validacao.fontes)}</p>}
    {texto(validacao.jogo) && <p>{texto(validacao.jogo)}</p>}
    <h3>Créditos de mídia</h3>
    <Paragrafos valor={p.ficha.creditosDeMidia} caminho="/ficha/creditosDeMidia" />
  </>;
}
