import { useMemo, useState } from 'react';
import { ids, objetoOuVazio, texto } from '../../editorial/editores.ts';
import { alternar, id, titulo, type Registro } from '../../editorial/previa.ts';
import { chave, normalizar } from '../../editorial/roteiro.ts';
import { ehVideoDoGuia } from '../../validacao-do-guia-online.ts';
import { Foto, LinkChecklist, LinkMapa, LinkMeta, LinkRoteiro, Pagina, Paragrafos, Pendencia, usarPrevia } from './comum.tsx';

function Video({ video, caminho }: { video: Registro; caminho: string }) {
  const valido = ehVideoDoGuia(video);
  return <section>
    <h4>{texto(video.titulo) || 'Vídeo'}</h4>
    <p>{texto(video.canal)} · {texto(video.video)}</p>
    <p>{texto(video.resumo)}</p>
    {valido ? <p>Início em {Number(video.inicio)} s{video.fim !== undefined && ' · Fim em ' + Number(video.fim) + ' s'}{' '}
      <a href={'https://www.youtube.com/watch?v=' + texto(video.video) + '&t=' + Number(video.inicio) + 's'}
        target="_blank" rel="noopener noreferrer">Abrir no YouTube</a>
    </p> : <Pendencia caminho={caminho}>Referência de vídeo incompleta ou inválida.</Pendencia>}
  </section>;
}

function Locais({ registro }: { registro: Registro }) {
  const { p } = usarPrevia();
  const pontos = p.locais.get(registro);
  return pontos?.length ? <details>
    <summary>Locais no mapa</summary>
    <div className="vinculos-guia">
      <Pagina registros={pontos} render={pt => <LinkMapa key={chave(pt)} ponto={pt} />} />
    </div>
  </details> : null;
}

function Etapa({ passo, posicao }: { passo: Registro; posicao: number }) {
  const { p, ctx, s } = usarPrevia();
  const caminho = p.caminho(passo);
  const [aberta, expandir] = useState(s.passo === chave(passo));
  const metas = ctx.porPasso.get(passo) ?? [];
  return <details className="etapa-guia" open={aberta} onToggle={e => expandir(e.currentTarget.open)}>
    <summary data-destino={chave(passo)}>
      <span>{posicao + 1}</span> {titulo(passo)}
      <small>{texto(passo.onde) || 'Local pendente'}</small>
    </summary>
    {aberta && <div>
      {texto(passo.aviso) && <p className="aviso-guia">{texto(passo.aviso)}</p>}
      <Paragrafos valor={passo.instrucoes} caminho={caminho + '/instrucoes'} />
      <div className="conferencia-guia">
        <strong>Confira</strong>
        <p>{texto(passo.conferir) || <Pendencia caminho={caminho + '/conferir'}>Conferência pendente.</Pendencia>}</p>
      </div>
      {passo.foto !== undefined && <Foto foto={objetoOuVazio(passo.foto)} />}
      {passo.video !== undefined && <Video video={objetoOuVazio(passo.video)} caminho={caminho + '/video'} />}
      <div className="vinculos-guia">
        {metas.map(meta => <LinkMeta key={chave(meta)} meta={meta} />)}
        {ids(passo.itens).map((v, i) => <LinkChecklist key={i} item referencia={v} caminho={caminho + '/itens/' + i} />)}
      </div>
      <Locais registro={passo} />
    </div>}
  </details>;
}

function Capitulo({ capitulo }: { capitulo: Registro }) {
  const { p, ctx, s, mudar } = usarPrevia();
  const etapas = p.passos.get(capitulo)!;
  const metas = ctx.porCapitulo.get(capitulo) ?? [];
  const atual = id(capitulo) === s.atual;
  const posicao = p.capitulos.indexOf(capitulo);
  const destino = etapas.findIndex(r => chave(r) === s.passo);
  const [pagina, paginar] = useState(Math.floor(Math.max(destino, 0) / 40));
  const selecionar = (c: Registro) => mudar({ capitulo: chave(c), passo: undefined }, chave(c));
  return <>
    <div className="linha-guia">
      <label>Capítulo<select value={chave(capitulo)} onChange={e => {
        const c = p.capitulos.find(r => chave(r) === Number(e.currentTarget.value));
        if (c) selecionar(c);
      }}>
        {p.capitulos.map(r => {
          const expansao = p.porExpansao.get(texto(r.expansao));
          return <option key={chave(r)} value={chave(r)}>{expansao && titulo(expansao) + ' · '}{titulo(r)}</option>;
        })}
      </select></label>
      <button className="botao" disabled={p.porCapitulo.get(id(capitulo)) !== capitulo}
        onClick={() => mudar({ atual: atual ? undefined : id(capitulo) })}>
        {atual ? 'Capítulo atual · desmarcar' : 'Marcar como capítulo atual'}
      </button>
    </div>
    <h3 tabIndex={-1} data-destino={chave(capitulo)}>{titulo(capitulo)}</h3>
    <p>{texto(capitulo.local) || 'Local pendente'}</p>
    {texto(capitulo.aviso) && <div className="aviso-guia">
      <strong>Antes de avançar</strong><p>{texto(capitulo.aviso)}</p>
    </div>}
    {!etapas.length && <Pendencia caminho={p.caminho(capitulo) + '/passos'}>Sem etapas.</Pendencia>}
    {etapas.slice(pagina * 40, pagina * 40 + 40).map((passo, i) =>
      <Etapa key={chave(passo)} passo={passo} posicao={pagina * 40 + i} />)}
    {etapas.length > 40 && <div className="linha-guia">
      <button className="botao" disabled={!pagina} onClick={() => paginar(pagina - 1)}>Etapas anteriores</button>
      <span>{pagina * 40 + 1}–{Math.min(pagina * 40 + 40, etapas.length)} de {etapas.length}</span>
      <button className="botao" disabled={(pagina + 1) * 40 >= etapas.length} onClick={() => paginar(pagina + 1)}>Próximas etapas</button>
    </div>}
    {metas.length > 0 && <details>
      <summary>{ctx.edicao?.plataforma === 'playstation' ? 'Troféus' : 'Conquistas'} deste capítulo ({metas.length})</summary>
      <div className="vinculos-guia"><Pagina registros={metas} render={m => <LinkMeta key={chave(m)} meta={m} />} /></div>
    </details>}
    <div className="vinculos-guia">
      {ids(capitulo.listas).map((v, i) => <LinkChecklist key={i} referencia={v} caminho={p.caminho(capitulo) + '/listas/' + i} />)}
    </div>
    <Locais registro={capitulo} />
    <div className="linha-guia">
      <button className="botao" disabled={!posicao} onClick={() => selecionar(p.capitulos[posicao - 1])}>Capítulo anterior</button>
      <button className="botao" disabled={posicao === p.capitulos.length - 1} onClick={() => selecionar(p.capitulos[posicao + 1])}>Próximo capítulo</button>
    </div>
  </>;
}

export function Roteiro() {
  const { p, s } = usarPrevia();
  const c = p.capitulos.find(v => chave(v) === s.capitulo) ?? p.porCapitulo.get(s.atual ?? '') ?? p.capitulos[0];
  return c ? <Capitulo key={chave(c) + '/' + s.passo} capitulo={c} /> :
    <Pendencia caminho="/ficha/capitulos">Roteiro sem capítulos.</Pendencia>;
}

function Vinculos({ registro, item }: { registro: Registro; item?: boolean }) {
  const { p, ctx } = usarPrevia();
  const refs = (item ? p.refs.refsItens : p.refs.refsListas).get(id(registro)) ?? [];
  return <div className="vinculos-guia">
    {refs.map((ref, i) => {
      if (ref.tipo === 'Mapa') return <LinkMapa key={i} ponto={ref.ponto} />;
      if (ref.tipo === 'Conquista') return ctx.aplicavel(ref.meta) && <LinkMeta key={i} meta={ref.meta} />;
      return <LinkRoteiro key={i} capitulo={id(ref.capitulo)} origem={ref.passo}
        caminho={p.caminho(ref.passo ?? ref.capitulo)} />;
    })}
  </div>;
}

function Linha({ item }: { item: Registro }) {
  const { p, s, mudar } = usarPrevia();
  const marcado = s.itens.has(id(item));
  return <div className="item-guia" tabIndex={-1} data-destino={chave(item)}>
    <label className="marcacao-guia">
      <input type="checkbox" checked={marcado} disabled={p.porItem.get(id(item)) !== item}
        onChange={() => mudar({ itens: alternar(s.itens, id(item)) })} />
      {texto(item.texto) || 'Texto pendente'}
    </label>
    {p.porItem.get(id(item)) !== item && <Pendencia caminho={p.caminho(item)}>ID inválido ou repetido.</Pendencia>}
    <Vinculos registro={item} item />
  </div>;
}

function Lista({ lista, linhas, abrir }: { lista: Registro; linhas: Registro[]; abrir: boolean }) {
  const { p, s } = usarPrevia();
  const [aberta, expandir] = useState(abrir);
  const itens = p.itensDe.get(lista)!;
  const feitos = itens.filter(r => s.itens.has(id(r))).length;
  const alvo = linhas.find(r => chave(r) === s.item);
  const ordenadas = alvo ? [alvo, ...linhas.filter(r => r !== alvo)] : linhas;
  return <details open={aberta} onToggle={e => expandir(e.currentTarget.open)}>
    <summary data-destino={chave(lista)}>{titulo(lista)} · {feitos} de {itens.length}
      {lista.colecionaveis === true && ' · Colecionáveis'}
    </summary>
    {aberta && <>
      <Vinculos registro={lista} />
      {!itens.length && <Pendencia caminho={p.caminho(lista)}>Lista vazia.</Pendencia>}
      <Pagina registros={ordenadas} render={r => <Linha key={chave(r)} item={r} />} />
    </>}
  </details>;
}

export function Checklist() {
  const { s } = usarPrevia();
  return <Listas key={s.lista + '/' + s.item} />;
}

function Listas() {
  const { p, ctx, s } = usarPrevia();
  const [busca, buscar] = useState('');
  const [pendentes, filtrar] = useState(false);
  const termo = normalizar(busca.trim());
  const grupos = useMemo(() => ctx.listas.flatMap(lista => {
    const refs = p.refs.refsListas.get(id(lista)) ?? [];
    const locais = refs.flatMap(r => r.tipo === 'Roteiro' ? [titulo(r.capitulo), texto(r.capitulo.local)] : []);
    const corresponde = normalizar([titulo(lista), ...locais].join(' ')).includes(termo);
    const linhas = p.itensDe.get(lista)!.filter(r => (corresponde || normalizar(texto(r.texto)).includes(termo))
      && (!pendentes || !s.itens.has(id(r))));
    return linhas.length || !termo && !pendentes ? [{ lista, linhas }] : [];
  }), [p, ctx, termo, pendentes, s.itens]);
  return <div>
    <div className="linha-guia">
      <label>Buscar item ou local<input type="search" value={busca} onChange={e => buscar(e.currentTarget.value)} /></label>
      <label className="marcacao-guia"><input type="checkbox" checked={pendentes} onChange={() => filtrar(!pendentes)} />Só pendentes</label>
    </div>
    {!grupos.length && <p role="status">Nenhum item encontrado.</p>}
    {grupos.map(({ lista, linhas }) => <Lista key={chave(lista) + '/' + Boolean(termo)} lista={lista} linhas={linhas}
      abrir={!!termo || s.lista === chave(lista) || grupos.length === 1} />)}
  </div>;
}
