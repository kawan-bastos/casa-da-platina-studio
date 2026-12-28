import { useMemo, useState } from 'react';
import { chaves, ids, texto } from '../../editorial/editores.ts';
import { alternar, id, revelar, titulo, type Registro, type Spoilers } from '../../editorial/previa.ts';
import { chave, normalizar } from '../../editorial/roteiro.ts';
import { Imagem, LinkChecklist, LinkMapa, LinkRoteiro, Pagina, Pendencia, usarPrevia } from './comum.tsx';

export function Progresso() {
  const { ctx, s } = usarPrevia();
  const total = ctx.base.length;
  const feitas = ctx.base.filter(m => s.conquistas.has(id(m))).length;
  return <div className="progresso-guia">
    <strong>{texto(ctx.edicao?.rotulo) || 'Objetivos comuns'}</strong>
    <span>Jogo base · {feitas} de {total} {ctx.edicao?.plataforma === 'playstation' ? 'troféus' : 'conquistas'}</span>
    {total > 0 && <progress aria-label="Progresso no jogo base" value={feitas} max={total} />}
    {ctx.platina && <span>Platina · {s.conquistas.has(id(ctx.platina)) ? 'Desbloqueada' : 'Pendente'}</span>}
    {ctx.edicao?.platina !== undefined && !ctx.platina && <Pendencia caminho="/ficha/edicoes">Platina indisponível nesta edição.</Pendencia>}
    {ctx.edicao?.plataforma === 'steam' && <small>Simulação sem sincronização Steam</small>}
  </div>;
}

export function SeletorSpoilers() {
  const { s, mudar } = usarPrevia();
  return <label>Spoilers
    <select value={s.spoilers} onChange={e => mudar({ spoilers: e.currentTarget.value as Spoilers })}>
      <option value="sem_spoilers">Sem spoilers</option>
      <option value="baseado_no_progresso">Com base no progresso</option>
      <option value="completo">Completo</option>
    </select>
  </label>;
}

function ComoConseguir({ meta }: { meta: Registro }) {
  const { p, ctx, s } = usarPrevia();
  const caminho = p.caminho(meta);
  const capitulo = texto(meta.capitulo);
  const c = p.porCapitulo.get(capitulo);
  const referencias = ids(meta.passos);
  const etapas = c ? p.passos.get(c)! : [];
  const passos = meta === ctx.platina ? [] : meta.passos !== undefined
    ? etapas.filter(r => referencias.includes(id(r)))
    : c && ctx.totaisPorCapitulo.get(id(c)) === 1 ? etapas : [];
  return <div className="detalhes-meta">
    <p>{texto(meta.descricao) || <Pendencia caminho={caminho}>Descrição pendente.</Pendencia>}</p>
    <Pagina registros={passos} render={(r, i) => <section key={chave(r)}>
      <h4>{titulo(r)}</h4>
      <p>{texto(r.onde)}</p>
      {(r.aviso || i === 0 && c?.aviso) && <p className="aviso-guia">{texto(r.aviso ?? c?.aviso)}</p>}
      {ids(r.instrucoes).map((linha, j) => <p key={j}>{linha}</p>)}
      {texto(r.conferir) && <p className="conferencia-guia">{texto(r.conferir)}</p>}
    </section>} />
    <div className="vinculos-guia">
      <LinkRoteiro capitulo={capitulo} passo={primeiroPasso(meta)} caminho={caminho} />
      <Pagina registros={referencias.slice(1)} render={(passo, i) => <LinkRoteiro key={i} capitulo={capitulo} passo={passo} caminho={caminho} />} />
      {ids(meta.listas).map((v, i) => <LinkChecklist key={i} referencia={v} caminho={caminho} />)}
      <Pagina registros={p.locaisPorMeta.get(id(meta)) ?? []} render={pt => <LinkMapa key={chave(pt)} ponto={pt} />} />
    </div>
    {s.conquistas.has(id(meta)) && <small>Desbloqueio simulado</small>}
  </div>;
}

function primeiroPasso(meta: Registro) {
  if (meta.passos === undefined || Array.isArray(meta.passos) && !meta.passos.length) return undefined;
  return Array.isArray(meta.passos) ? texto(meta.passos[0]) : '';
}

function Cartao({ meta, objetivos }: { meta: Registro; objetivos: boolean }) {
  const { p, ctx, s, mudar } = usarPrevia();
  const edicao = ctx.edicao;
  const marcada = s.conquistas.has(id(meta));
  const foco = s.meta === chave(meta);
  const mostrar = !objetivos || meta.oculta !== true || marcada || foco || revelar(p, s, texto(meta.capitulo));
  const steam = edicao?.plataforma === 'steam' ? edicao : undefined;
  const erro = ctx.conferirSteam?.(id(meta));
  const podeMarcar = p.porMeta.get(id(meta)) === meta;
  return <section className="cartao-meta" data-destino={chave(meta)} tabIndex={-1}>
    {mostrar && meta.icone && <Imagem referencia={texto(meta.icone)} descricao={'Ícone · ' + titulo(meta)} classe="icone-guia" />}
    <div>
      <h4>{titulo(meta)}</h4>
      <small>
        {edicao?.plataforma === 'playstation' && texto(meta.grau)}
        {edicao?.plataforma === 'xbox' && typeof meta.gamerscore === 'number' && meta.gamerscore + ' G'}
        {steam && (erro ? <Pendencia caminho={p.caminho(steam) + '/steam'}>{erro}</Pendencia> : texto(chaves(steam)[id(meta)]))}
      </small>
      {objetivos ? <details key={String(foco)} open={foco || undefined}>
        <summary>Como conseguir</summary>
        {mostrar ? <ComoConseguir meta={meta} /> : <p>Detalhes ocultos pelo modo de spoilers.</p>}
      </details> : <>
        <p>{texto(meta.descricao) || <Pendencia caminho={p.caminho(meta)}>Descrição pendente.</Pendencia>}</p>
        <div className="vinculos-guia">
          <LinkRoteiro capitulo={texto(meta.capitulo)} passo={primeiroPasso(meta)} caminho={p.caminho(meta)} />
          {ids(meta.listas).map((v, i) => <LinkChecklist key={i} referencia={v} caminho={p.caminho(meta)} />)}
        </div>
      </>}
    </div>
    {podeMarcar ? <label className="marcacao-guia">
      <input type="checkbox" checked={marcada} onChange={() => mudar({ conquistas: alternar(s.conquistas, id(meta)) })} />
      {marcada ? 'Desbloqueada' : 'Desbloquear'}
    </label> : <Pendencia caminho={p.caminho(meta)}>ID inválido ou repetido</Pendencia>}
  </section>;
}

export function Conquistas({ objetivos = false }: { objetivos?: boolean }) {
  const { p, ctx, s, mudar } = usarPrevia();
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('todas');
  const [grupo, escolher] = useState(ctx.grupos.has('') ? '' : ctx.grupos.keys().next().value ?? '');
  const termo = normalizar(busca.trim());
  const trofeus = ctx.edicao?.plataforma === 'playstation';
  const unidade = trofeus ? 'troféus' : 'conquistas';
  const grupos = objetivos ? [s.expansao] : grupo === '*' ? [...ctx.grupos.keys()] : [grupo];
  const resultados = useMemo(() => {
    const listas = [...ctx.grupos].map(([nome, metas]) => {
      const selecionadas = metas.filter(m => filtro === 'todas' || s.conquistas.has(id(m)) === (filtro === 'feitas'));
      const visiveis = selecionadas.filter(m => {
        if (!objetivos && s.ocultar && m.oculta === true) return false;
        if (!termo) return true;
        const descricao = objetivos && m.oculta === true && !s.conquistas.has(id(m)) && !revelar(p, s, texto(m.capitulo))
          ? '' : texto(m.descricao);
        return normalizar(texto(m.titulo) + ' ' + descricao).includes(termo);
      });
      const ocultas = !termo ? selecionadas.length - visiveis.length : 0;
      return { nome, visiveis, ocultas, total: metas.length, feitas: metas.filter(m => s.conquistas.has(id(m))).length };
    });
    return listas;
  }, [ctx, filtro, objetivos, p, s, termo]);
  const visiveis = resultados.filter(g => grupos.includes(g.nome) && (g.visiveis.length || g.ocultas));
  return <>
    {!objetivos && <Progresso />}
    <div className="linha-guia">
      <label>Buscar {unidade}<input type="search" value={busca} onChange={e => buscar(e.currentTarget.value)} /></label>
      {!objetivos && ctx.grupos.size > 1 && <label>Lista
        <select value={grupo} onChange={e => escolher(e.currentTarget.value)}>
          {[...ctx.grupos.keys()].map(g => <option key={g} value={g}>{g ? texto(p.porExpansao.get(g)?.titulo) || 'Expansão inválida' : 'Jogo base'}</option>)}
          <option value="*">Todas as listas</option>
        </select>
      </label>}
      <label>Situação<select value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
        <option value="todas">Todas</option><option value="feitas">Desbloqueadas</option><option value="pendentes">Pendentes</option>
      </select></label>
      {objetivos ? <SeletorSpoilers /> : ctx.metas.some(m => m.oculta === true) && <label className="marcacao-guia">
        <input type="checkbox" checked={s.ocultar} onChange={() => mudar({ ocultar: !s.ocultar })} />Ocultar spoilers
      </label>}
    </div>
    {!visiveis.length && <p role="status">{ctx.metas.length ? 'Nenhum resultado.' : 'Sem objetivos disponíveis nesta edição.'}</p>}
    {visiveis.map(({ nome, visiveis, ocultas, feitas, total }) => {
      const alvo = visiveis.find(m => chave(m) === s.meta);
      const ordenadas = alvo ? [alvo, ...visiveis.filter(m => m !== alvo)] : visiveis;
      return <section key={nome}>
        {!objetivos && <h3>{nome ? texto(p.porExpansao.get(nome)?.titulo) || 'Expansão inválida' : 'Jogo base'}</h3>}
        <p>{feitas} de {total} {unidade} · Simulação</p>
        <Pagina registros={ordenadas} render={m => <Cartao meta={m} key={chave(m)} objetivos={objetivos} />} />
        {ocultas > 0 && <p>{ocultas} {trofeus ? ocultas === 1 ? 'troféu oculto' : 'troféus ocultos' : ocultas === 1 ? 'conquista oculta' : 'conquistas ocultas'}</p>}
      </section>;
    })}
  </>;
}
