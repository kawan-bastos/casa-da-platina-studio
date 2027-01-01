import { useMemo, useState } from 'react';
import { alterarCampos, ids, texto } from '../editorial/editores.ts';
import type { BaseRaster, RegistroMarcador } from '../editorial/intercambio-marcadores.ts';
import { avaliarMarcador, type IndiceMarcadores } from '../editorial/lote-marcadores.ts';
import { idMapa, tituloMapa } from '../editorial/mapas.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { PreviaImagem, usarMidias } from './imagem.tsx';
import { Associar, DadosMarcador } from './importar-marcadores.tsx';
import { Pagina } from './intercambio.tsx';
import { VinculosMapa } from './vinculos-mapa.tsx';

type Props = { ctx: IndiceMarcadores; bases: Map<string, BaseRaster> };
type Pendente = RegistroMarcador & { fora?: boolean };

export function FilaMarcadores({ ctx, bases, selecionar }: Props & { selecionar: (r: Pendente) => void }) {
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('');
  const [regiao, limitar] = useState('');
  const [camada, filtrarCamada] = useState('');
  const linhas = useMemo(() => [...ctx.pendentes.values()].map(r => ({ r, analise: avaliarMarcador(ctx, r, bases) })), [ctx, bases]);
  const termo = normalizar(busca.trim());
  const visiveis = linhas.filter(({ r, analise }) => (!regiao || regiao === r.regiao) && (!camada || camada === r.ponto.camada)
    && (!termo || normalizar(analise.termos + ' ' + r.regiao + ' ' + texto(r.pesquisa?.localizacao)).includes(termo))
    && (!filtro || (filtro === 'fora' ? r.fora : filtro === 'referencias' ? analise.referencias.length :
      filtro === 'imagem' ? r.posicao && !analise.corresponde : filtro === 'sem-posicao' ? !r.posicao : !!analise.posicao)));
  return <>
    <input type="search" aria-label="Buscar na fila" placeholder="Buscar na fila" value={busca} onChange={e => buscar(e.currentTarget.value)} />
    <select aria-label="Região da fila" value={regiao} onChange={e => limitar(e.currentTarget.value)}>
      <option value="">Todas as regiões</option>
      {[...new Set(linhas.map(v => v.r.regiao))].map(id => <option key={id} value={id}>{id}</option>)}
    </select>
    <select aria-label="Camada da fila" value={camada} onChange={e => filtrarCamada(e.currentTarget.value)}>
      <option value="">Todas as camadas</option>
      {[...new Set(linhas.map(v => texto(v.r.ponto.camada)))].map(id => <option key={id} value={id}>{id}</option>)}
    </select>
    <select aria-label="Estado da fila" value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
      <option value="">Todos os estados</option><option value="sem-posicao">Sem posição</option>
      <option value="imagem">Imagem a conferir</option><option value="revisao">Revisão visual</option>
      <option value="referencias">Vínculos ou campos pendentes</option><option value="fora">Fora da publicação</option>
    </select>
    <Pagina key={termo + filtro + regiao + camada} lista={visiveis} render={({ r, analise }) =>
      <button key={idMapa(r.ponto)} onClick={() => selecionar(r)}>
        {tituloMapa(r.ponto)} · {idMapa(r.ponto)}
        <small>{r.regiao} / {texto(r.ponto.camada)} · {r.fora ? 'Fora da publicação' : analise.posicao ? 'Revisão visual' : 'Posicionar'}</small>
        <small>{texto(r.pesquisa?.localizacao)} · {analise.problemas.length + analise.conflitos.length} pendências</small>
      </button>} />
  </>;
}

export function PainelPendente({ ctx, bases, registro, posicao, mudar, posicionar, confirmar, guardar, cancelar, pronto, movendo }: Props & {
  registro: Pendente;
  posicao?: RegistroMarcador['posicao'];
  mudar: (r: Pendente) => void;
  posicionar: () => void;
  confirmar: () => void;
  guardar: (fora: boolean) => void;
  cancelar: () => void;
  pronto: boolean;
  movendo: boolean;
}) {
  const { ponto, pesquisa } = registro;
  const { indice: midias } = usarMidias();
  const [aviso, avisar] = useState('');
  const analise = avaliarMarcador(ctx, registro, bases);
  const { regiao, base, referencias, conflitos } = analise;
  return <>
    <h3>{tituloMapa(ponto)}</h3>
    <small>{idMapa(ponto)} · {registro.fora ? 'Fora da publicação' : 'Pendente'}{analise.anterior && ' · Atualização'}</small>
    <Associar ctx={ctx} registro={registro} mudar={a => mudar({ ...registro, regiao: a.regiao ?? registro.regiao,
      ponto: { ...ponto, camada: a.camada ?? ponto.camada } })} />
    {base && <small>Imagem atual · {base.imagem} · {base.largura} × {base.altura} px · {base.sha256}</small>}
    {conflitos.concat(analise.problemas).map(m => <small key={m} className="texto-erro">{m}</small>)}
    {movendo && <small>Clique na imagem ou use Enter na mira. Esc cancela.</small>}
    {posicao && <small>Provisória · X {posicao.x} · Y {posicao.y} px</small>}
    <button disabled={!regiao || !base || movendo} onClick={posicionar}>{posicao ? 'Ajustar posição' : 'Posicionar no mapa'}</button>
    <button className="principal" disabled={!posicao || !pronto || movendo || !!referencias.length || !!conflitos.length}
      onClick={confirmar}>Confirmar posição, imagem e vínculos</button>
    <div className="acoes-lista">
      <button onClick={() => guardar(false)}>Guardar na fila</button>
      <button onClick={cancelar}>Cancelar</button>
    </div>
    <button onClick={() => guardar(!registro.fora)}>{registro.fora ? 'Voltar à revisão' : 'Deixar fora da publicação'}</button>
    <DadosMarcador registro={registro} />
    {ponto.icone && <label>Ícone do marcador
      <select value={texto(ponto.icone)} onChange={e => mudar({ ...registro,
        ponto: alterarCampos(ponto, { icone: e.currentTarget.value || undefined }) })}>
        <option value="">Usar ícone da camada</option>
        {!midias.some(m => m.referencia === ponto.icone && !m.invalida) &&
          <option value={texto(ponto.icone)}>Indisponível · {texto(ponto.icone)}</option>}
        {midias.filter(m => !m.video && !m.invalida).map(m => <option key={m.referencia} value={m.referencia}>{m.nome}</option>)}
      </select>
    </label>}
    {ids(pesquisa?.imagens).map((ref, i) => <details key={i}><summary>Imagem de referência {i + 1}</summary>
      <PreviaImagem referencia={ref} /></details>)}
    {ids(pesquisa?.videos).map((url, i) => <button key={i} onClick={async () => {
      try { await navigator.clipboard.writeText(url); avisar('Endereço copiado.'); }
      catch { avisar('Selecione e copie o endereço nas referências.'); }
    }}>Copiar endereço do vídeo {i + 1}</button>)}
    {aviso && <small role="status">{aviso}</small>}
    <fieldset className="bloco-campos">
      <VinculosMapa indice={ctx.indice} ponto={ponto} leitura={false}
        mudar={campos => mudar({ ...registro, ponto: alterarCampos(ponto, campos) })} />
    </fieldset>
  </>;
}
