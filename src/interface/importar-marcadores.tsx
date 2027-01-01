import { useMemo, useState } from 'react';
import { ids, itens, objetoOuVazio, texto } from '../editorial/editores.ts';
import { lerMarcadores, type BaseRaster, type LoteMarcadores, type RegistroMarcador } from '../editorial/intercambio-marcadores.ts';
import { importarMarcadores, revisarMarcadores, type AjustesMarcador, type IndiceMarcadores } from '../editorial/lote-marcadores.ts';
import { avancada, idMapa, tituloMapa } from '../editorial/mapas.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { usarMidias } from './imagem.tsx';
import { ImportarJson, Pagina } from './intercambio.tsx';
import { Cartografia } from './cartografia.tsx';

type Props = { ctx: IndiceMarcadores; bases: Map<string, BaseRaster>; fechar: () => void };
type Linha = ReturnType<typeof revisarMarcadores>['linhas'][number];

export function DadosMarcador({ registro }: { registro: RegistroMarcador }) {
  const { ponto, pesquisa, base, posicao } = registro;
  return <>
    <p>{texto(ponto.texto)}</p>
    <small>Conquistas · {ids(ponto.conquistas).join(', ') || '—'} · Itens · {ids(ponto.itens).join(', ') || '—'}</small>
    <small>Destinos · {ids(ponto.destinosNoMapa).join(', ') || '—'}</small>
    {ponto.capitulo && <small>Roteiro · {texto(ponto.capitulo)} {texto(ponto.passo)}</small>}
    {itens(ponto.passosRelacionados).map((ref, i) => <small key={i}>Etapa relacionada · {texto(ref.capitulo)} / {texto(ref.passo)}</small>)}
    {ponto.spoiler && <small>Spoiler · Revelar em {texto(objetoOuVazio(ponto.spoiler).revelar_na_etapa)}</small>}
    {ponto.icone && <small>Ícone · {texto(ponto.icone)}</small>}
    {posicao && <small>X {posicao.x} · Y {posicao.y} px</small>}
    {base && <small>Origem · {base.regiao} · {base.largura} × {base.altura} px · {base.imagem} {base.sha256}</small>}
    {pesquisa && Object.entries(pesquisa).map(([campo, dado]) =>
      <small key={campo}>{campo} · {Array.isArray(dado) ? ids(dado).join(' · ') : texto(dado)}</small>)}
  </>;
}

export function Associar({ ctx, registro, mudar }: {
  ctx: IndiceMarcadores; registro: RegistroMarcador; mudar: (a: AjustesMarcador) => void;
}) {
  const { regiao, ponto } = registro;
  const camada = texto(ponto.camada);
  return <div className="campos-lote">
    <label>Região<select value={regiao} onChange={e => mudar({ regiao: e.currentTarget.value })}>
      {!ctx.regioes.has(regiao) && <option value={regiao}>Indisponível · {regiao}</option>}
      {[...ctx.regioes].map(([id, r]) => <option key={id} value={id} disabled={avancada(r)}>{tituloMapa(r)} · {id}</option>)}
    </select></label>
    <label>Camada<select value={camada} onChange={e => mudar({ camada: e.currentTarget.value })}>
      {!ctx.indice.porCamada.has(camada) && <option value={camada}>Nova ou ausente · {camada}</option>}
      {[...ctx.indice.porCamada].map(([id, c]) => <option key={id} value={id}>{tituloMapa(c)} · {id}</option>)}
    </select></label>
  </div>;
}

function ConferirBase({ linha, ativa, marcar }: { linha: Linha; ativa: boolean; marcar: (valor: boolean) => void }) {
  const { indice } = usarMidias();
  const [igual, conferir] = useState(false);
  const { base, posicao } = linha.analise;
  if (!base || !posicao) return null;
  return <>
    <Cartografia imagem={base.imagem} local={indice.find(m => m.referencia === base.imagem)?.local}
      tamanho={base} pontos={[]} provisoria={posicao} selecionar={() => {}} conferirImagem={conferir} />
    {linha.podeConfirmar && <label className="check">
      <input type="checkbox" disabled={!igual} checked={ativa} onChange={e => marcar(e.currentTarget.checked)} />
      Conferi a imagem e as posições verificadas da região {base.regiao}. Aplicar as elegíveis da seleção.
    </label>}
  </>;
}

function Revisar({ ctx, bases, fechar, lote, voltar }: Props & { lote: LoteMarcadores; voltar: () => void }) {
  const { projeto, alterar, ocupado } = usarMidias();
  const [ajustes, ajustar] = useState(new Map<number, AjustesMarcador>());
  const [criar, definirCamadas] = useState(new Set<string>());
  const [conferidas, definirBases] = useState(new Set<string>());
  const [atualizar, incluir] = useState(false);
  const [busca, buscar] = useState('');
  const [filtro, filtrar] = useState('');
  const [aberta, abrir] = useState<number>();
  const revisao = useMemo(() => revisarMarcadores(ctx, lote, bases, ajustes, atualizar, criar, conferidas),
    [ctx, lote, bases, ajustes, atualizar, criar, conferidas]);
  const { linhas, erros } = revisao;
  const selecionadas = linhas.filter(l => l.selecionada);
  const conflitos = selecionadas.filter(l => l.conflitos.length).length;
  const repetidos = new Set<string>();
  const vistos = new Set<string>();
  for (const l of linhas) {
    if (vistos.has(l.id)) repetidos.add(l.id);
    vistos.add(l.id);
  }
  const termo = normalizar(busca.trim());
  const visiveis = linhas.filter(l => (!termo || normalizar(l.analise.termos).includes(termo)) &&
    (!filtro || (filtro === 'novos' ? !l.atualizacao : filtro === 'atualizacoes' ? l.atualizacao :
      filtro === 'conflitos' ? l.conflitos.length : filtro === 'duplicados' ? repetidos.has(l.id) : l.analise.problemas.length)));
  const mudar = (l: Linha, a: AjustesMarcador) => {
    ajustar(new Map(ajustes).set(l.i, { ...ajustes.get(l.i), ...a }));
    definirBases(new Set());
  };
  const faltam = lote.camadas.filter(c => !ctx.indice.porCamada.has(idMapa(c)));
  const contar = (condicao: (l: Linha) => unknown) => linhas.filter(condicao).length;
  return <div className="lote-roteiro lote-marcadores">
    <p>{texto(lote.jogo.titulo)} · {texto(lote.jogo.id)} · Mapa {lote.mapa}</p>
    <small>Regiões · {[...new Set(linhas.map(l => l.registro.regiao))].join(', ')}<br />
      Camadas · {[...new Set(linhas.map(l => texto(l.registro.ponto.camada)))].join(', ')}</small>
    <p>{linhas.length} marcadores · {contar(l => !l.atualizacao)} novos · {contar(l => l.atualizacao)} atualizações · {repetidos.size} IDs repetidos<br />
      {contar(l => !l.registro.posicao)} sem posição · {contar(l => l.analise.invalida)} inválidas · {contar(l => l.registro.estado === 'proposta')} propostas · {contar(l => l.analise.corresponde)} bases correspondentes<br />
      {contar(l => l.analise.referencias.length)} com referências ou campos pendentes · {contar(l => l.registro.pesquisa)} com pesquisa</p>
    <label className="check"><input type="checkbox" checked={atualizar} onChange={e => {
      incluir(e.currentTarget.checked);
      definirBases(new Set());
    }} />Incluir atualizações e vínculos</label>
    {faltam.length > 0 && <details><summary>Criar camadas usadas na seleção ({faltam.length})</summary>
      <Pagina lista={faltam} render={c => <label className="check" key={idMapa(c)}>
        <input type="checkbox" checked={criar.has(idMapa(c))} onChange={e => {
          const novas = new Set(criar);
          if (e.currentTarget.checked) novas.add(idMapa(c));
          else novas.delete(idMapa(c));
          definirCamadas(novas);
          definirBases(new Set());
        }} />{tituloMapa(c)} · {idMapa(c)}</label>} />
    </details>}
    <div className="campos-lote">
      <input type="search" placeholder="Buscar marcadores" aria-label="Buscar marcadores" value={busca} onChange={e => buscar(e.currentTarget.value)} />
      <select aria-label="Filtrar marcadores" value={filtro} onChange={e => filtrar(e.currentTarget.value)}>
        <option value="">Todos</option><option value="novos">Novos</option><option value="atualizacoes">Atualizações</option>
        <option value="conflitos">Conflitos</option><option value="duplicados">IDs repetidos</option><option value="pendencias">Pendências</option>
      </select>
    </div>
    {repetidos.size > 0 && <button className="botao" onClick={() => {
      const novos = new Map(ajustes);
      const usados = new Set<string>();
      for (const l of selecionadas) {
        if (usados.has(l.id)) novos.set(l.i, { ...novos.get(l.i), ignorar: true });
        usados.add(l.id);
      }
      ajustar(novos);
    }}>Ignorar duplicatas após a primeira selecionada</button>}
    <div className="propostas-lote">
      <Pagina key={termo + filtro} lista={visiveis} render={l => <div key={l.i}>
        <div className="linha-vinculo">
          <input type="checkbox" aria-label={'Importar ' + l.id} checked={l.selecionada} disabled={l.atualizacao && !atualizar}
            onChange={e => mudar(l, { ignorar: !e.currentTarget.checked })} />
          <button className="botao" aria-expanded={aberta === l.i} onClick={() => abrir(aberta === l.i ? undefined : l.i)}>
            {tituloMapa(l.registro.ponto)} · {l.id} · {l.registro.regiao} / {texto(l.registro.ponto.camada)}
            <small>{l.atualizacao ? 'Atualização' : 'Novo'} · {l.conflitos.length ? 'Conflito' : l.confirmar ? 'Aplicar' : 'Fila'} · {l.analise.problemas.join(' · ')}</small>
          </button>
        </div>
        {aberta === l.i && <div className="bloco-campos">
          <Associar ctx={ctx} registro={l.registro} mudar={a => mudar(l, a)} />
          <DadosMarcador registro={l.registro} />
          {l.atualizacao && <>
            <small>Atual · {tituloMapa(l.analise.anterior ?? ctx.pendentes.get(l.id)!.ponto)} · {texto(l.analise.anterior?.texto)}</small>
            <label className="check"><input type="checkbox" checked={!!ajustes.get(l.i)?.aceitar}
              onChange={e => mudar(l, { aceitar: e.currentTarget.checked })} />Confirmo o mesmo objetivo e os vínculos propostos</label>
          </>}
          {l.conflitos.map(m => <small className="texto-erro" key={m}>{m}</small>)}
          {l.analise.posicao && <ConferirBase key={l.registro.regiao} linha={l} ativa={conferidas.has(l.registro.regiao)}
            marcar={valor => {
              const novas = new Set(conferidas);
              if (valor) novas.add(l.registro.regiao);
              else novas.delete(l.registro.regiao);
              definirBases(novas);
            }} />}
        </div>}
      </div>} />
    </div>
    {erros.map(m => <p className="texto-erro" key={m}>{m}</p>)}
    {projeto !== ctx.p && <p className="texto-erro">O projeto mudou. Reabra a importação.</p>}
    <div className="linha-acao">
      <small>{selecionadas.filter(l => l.confirmar).length} para aplicar · {selecionadas.filter(l => !l.confirmar).length} na fila · {conflitos} conflitos</small>
      <button className="botao" onClick={voltar}>Voltar ao JSON</button>
      <button className="botao principal" disabled={ocupado || projeto !== ctx.p || !selecionadas.length || !!conflitos || !!erros.length}
        onClick={() => { alterar(importarMarcadores(projeto, revisao)); fechar(); }}>Confirmar importação</button>
    </div>
  </div>;
}

export function ImportarMarcadores(props: Props) {
  return <ImportarJson tipo="marcadores" ler={lerMarcadores} fechar={props.fechar}
    revisarLote={(lote, voltar) => <Revisar {...props} lote={lote} voltar={voltar} />} />;
}
