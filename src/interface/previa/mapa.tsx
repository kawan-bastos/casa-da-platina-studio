import { useMemo, useState } from 'react';
import { ids, itens, objetoOuVazio, texto } from '../../editorial/editores.ts';
import { alternar, identificador, revelar, titulo, type Registro } from '../../editorial/previa.ts';
import { chave, normalizar } from '../../editorial/roteiro.ts';
import { Imagem, LinkChecklist, LinkMapa, LinkMeta, LinkRoteiro, Pagina, Pendencia, usarPrevia } from './comum.tsx';
import { SeletorSpoilers } from './conquistas.tsx';

function Marcador({ ponto }: { ponto: Registro }) {
  const { p, ctx, s, mudar } = usarPrevia();
  const id = identificador(ponto);
  const camada = p.porCamada.get(texto(ponto.camada));
  const spoiler = objetoOuVazio(ponto.spoiler);
  const capitulo = texto(spoiler.revelar_na_etapa);
  const caminho = p.caminho(ponto);
  const icone = texto(ponto.icone ?? camada?.icone);
  const passos = [ponto, ...itens(ponto.passosRelacionados)].filter(r => r.capitulo !== undefined);
  return <section tabIndex={-1} data-destino={chave(ponto)}>
    <div className="linha-guia">
      {icone && <Imagem referencia={icone} descricao="Ícone do marcador" classe="icone-guia" />}
      <h3>{titulo(ponto)}</h3>
      <label className="marcacao-guia">
        <input type="checkbox" disabled={p.porPonto.get(id) !== ponto} checked={s.pontos.has(id)}
          onChange={() => mudar({ pontos: alternar(s.pontos, id) })} />
        Concluído
      </label>
    </div>
    <small>{camada ? titulo(camada) : 'Camada indisponível'} · X {typeof ponto.x === 'number' ? ponto.x : '—'} · Y {typeof ponto.y === 'number' ? ponto.y : '—'}</small>
    <p>{texto(ponto.texto) || 'Descrição pendente'}</p>
    {ponto.spoiler != null && (revelar(p, s, capitulo) ? <p className="aviso-guia">{texto(spoiler.texto)}</p> :
      <small>Detalhes ocultos pelo modo de spoilers.</small>)}
    {ponto.spoiler != null && !p.porCapitulo.has(capitulo) && <Pendencia caminho={caminho}>Revelação sem capítulo válido.</Pendencia>}
    <div className="vinculos-guia">
      {passos.map((r, i) => <LinkRoteiro key={i} capitulo={texto(r.capitulo)} passo={r.passo === undefined ? undefined : texto(r.passo)} caminho={caminho} />)}
      {ids(ponto.destinosNoMapa).map((v, i) => {
        const destino = p.porPonto.get(v);
        return destino ? <LinkMapa ponto={destino} key={i} /> : <Pendencia key={i} caminho={caminho}>Marcador indisponível · {v}</Pendencia>;
      })}
      {ids(ponto.conquistas).map((v, i) => {
        const meta = p.porMeta.get(v);
        if (!meta) return <Pendencia key={i} caminho={caminho}>Conquista indisponível · {v}</Pendencia>;
        return ctx.aplicavel(meta) && <LinkMeta key={i} meta={meta} />;
      })}
      {ids(ponto.itens).map((v, i) => <LinkChecklist key={i} item referencia={v} caminho={caminho} />)}
    </div>
  </section>;
}

function Regiao({ regiao }: { regiao: Registro }) {
  const { p, s, mudar } = usarPrevia();
  const [camada, escolher] = useState('');
  const [busca, buscar] = useState('');
  const termo = normalizar(busca.trim());
  const pontos = p.pontos.get(regiao)!;
  const visiveis = useMemo(() => pontos.filter(pt => (!camada || pt.camada === camada)
    && (!termo || normalizar([pt.titulo, pt.texto, pt.termos_busca].map(texto).join(' ')).includes(termo))), [pontos, camada, termo]);
  const selecionado = visiveis.find(pt => chave(pt) === s.ponto);
  const terreno = objetoOuVazio(regiao.terreno);
  const largura = typeof regiao.largura === 'number' ? regiao.largura : 0;
  const altura = typeof regiao.altura === 'number' ? regiao.altura : 0;
  const raster = Number.isSafeInteger(largura) && largura > 0 && Number.isSafeInteger(altura) && altura > 0;
  const feitos = pontos.filter(pt => s.pontos.has(identificador(pt))).length;
  return <>
    <div className="linha-guia">
      <label>Camada<select value={camada} onChange={e => escolher(e.currentTarget.value)}>
        <option value="">Todas</option>
        {p.camadas.map(c => <option key={chave(c)} value={identificador(c)}>{titulo(c)}</option>)}
      </select></label>
      <label>Buscar marcador<input type="search" value={busca} onChange={e => buscar(e.currentTarget.value)} /></label>
      <SeletorSpoilers />
    </div>
    <p>{feitos} de {pontos.length} pontos concluídos</p>
    {regiao.terreno !== undefined ? <section>
      <p>O Studio exibe os dados do atlas e os marcadores. A visualização do terreno em blocos está indisponível nesta versão.</p>
      <small>{texto(terreno.fonte)} · {largura} × {altura} · Zoom {typeof terreno.zoomMinimo === 'number' ? terreno.zoomMinimo : '—'}–{typeof terreno.zoomMaximo === 'number' ? terreno.zoomMaximo : '—'}</small>
    </section> : raster ? <div className="raster-guia" style={{ aspectRatio: largura + '/' + altura }}>
      <Imagem referencia={texto(regiao.imagem)} descricao={titulo(regiao)} />
      {visiveis.slice(0, 150).map(pt => {
        const { x, y } = pt;
        if (typeof x !== 'number' || typeof y !== 'number' || x < 0 || x > largura || y < 0 || y > altura) return null;
        return <button key={chave(pt)} title={titulo(pt)} aria-label={titulo(pt)} aria-pressed={selecionado === pt}
          className={s.pontos.has(identificador(pt)) ? 'concluido' : ''}
          style={{ left: 100 * x / largura + '%', top: 100 * y / altura + '%' }}
          onClick={() => mudar({ ponto: chave(pt), regiao: chave(regiao) }, chave(pt))} />;
      })}
    </div> : <Pendencia caminho={p.caminho(regiao)}>Dimensões inválidas.</Pendencia>}
    {regiao.terreno === undefined && visiveis.length > 150 && <small>Primeiros 150 pontos sobre a imagem. Use a busca ou a camada para restringir a seleção.</small>}
    {selecionado && <Marcador ponto={selecionado} />}
    {!visiveis.length && <p role="status">Nenhum marcador encontrado.</p>}
    <div className="lista-mapa">
      <Pagina registros={visiveis} render={pt => <button key={chave(pt)} className="atalho" onClick={() => mudar({ ponto: chave(pt), regiao: chave(regiao) }, chave(pt))}>
        {titulo(pt)}{s.pontos.has(identificador(pt)) && ' · Concluído'}
      </button>} />
    </div>
  </>;
}

export function Mapa() {
  const { p, s, mudar } = usarPrevia();
  const regiao = p.regioes.find(r => chave(r) === s.regiao) ?? p.regioes[0];
  return <article className="mapa-guia">
    <h2 tabIndex={-1} data-destino="secao">{titulo(p.mapa)}</h2>
    {!regiao ? <Pendencia caminho="/mapa/regioes">Mapa sem regiões disponíveis.</Pendencia> : <>
      <label>Região<select value={chave(regiao)} onChange={e => mudar({ regiao: Number(e.currentTarget.value), ponto: undefined })}>
        {p.regioes.map(r => <option key={chave(r)} value={chave(r)}>{titulo(r)}</option>)}
      </select></label>
      <Regiao key={chave(regiao) + '/' + s.ponto} regiao={regiao} />
      <p>{texto(p.mapa.credito)}</p>
    </>}
  </article>;
}
