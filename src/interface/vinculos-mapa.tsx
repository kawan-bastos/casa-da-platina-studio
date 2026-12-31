import { usarConfirmacao } from './dialogo.tsx';
import { useState } from 'react';
import { aplica, fichaDe, ids, itens, nome, objetoOuVazio, registros, texto, type Campos } from '../editorial/editores.ts';
import { idMapa, tituloMapa, type IndiceMapa } from '../editorial/mapas.ts';
import { chave, normalizar } from '../editorial/roteiro.ts';
import type { Json, ObjetoJson } from '../editorial/json.ts';
import { usarMidias } from './imagem.tsx';

type Opcao = { id: string; rotulo: string; abrir?: () => void };

function Vinculos({ titulo, opcoes, bruto, mudar, leitura }: {
  titulo: string;
  opcoes: Opcao[];
  bruto: Json | undefined;
  leitura: boolean;
  mudar: (ids: string[]) => void;
}) {
  const [busca, buscar] = useState('');
  const valores = ids(bruto);
  const invalido = bruto !== undefined && (!Array.isArray(bruto) || bruto.length !== valores.length);
  const termo = normalizar(busca);
  const disponiveis = opcoes.filter(o => !valores.includes(o.id) && (!termo || normalizar(o.rotulo + ' ' + o.id).includes(termo)));
  return <details>
    <summary>{titulo} ({valores.length})</summary>
    <div className="bloco-campos">
      {invalido && <small className="texto-erro">Lista inválida. Confira os dados de origem.</small>}
      {valores.map((id, i) => {
        const opcao = opcoes.find(o => o.id === id);
        return <div key={i} className="linha-vinculo">
          {opcao ? opcao.abrir ? <button onClick={opcao.abrir}>{opcao.rotulo}</button> : <small>{opcao.rotulo}</small>
            : <small className="texto-erro">Referência inválida · {id}</small>}
          {!leitura && !invalido && <button aria-label={'Remover ' + id} onClick={() => mudar(valores.filter((_, n) => n !== i))}>Remover</button>}
        </div>;
      })}
      {!leitura && !invalido && <><input type="search" placeholder={'Buscar em ' + titulo.toLowerCase()} aria-label={'Buscar ' + titulo} value={busca}
        onChange={e => buscar(e.currentTarget.value)} />
      <select aria-label={'Adicionar em ' + titulo} value="" onChange={e => mudar([...valores, e.currentTarget.value])}>
        <option value="">Adicionar · {disponiveis.length} disponíveis</option>
        {disponiveis.slice(0, 100).map(o => <option key={o.id} value={o.id}>{o.rotulo} · {o.id}</option>)}
      </select>
      {disponiveis.length > 100 && <small>Primeiros 100 resultados. Refine a busca.</small>}</>}
    </div>
  </details>;
}

function Seletor({ rotulo, valor, opcoes, mudar }: {
  rotulo: string; valor: string; opcoes: Map<string, ObjetoJson>; mudar: (id: string) => void;
}) {
  return <label>{rotulo}
    <select value={valor} onChange={e => mudar(e.currentTarget.value)}>
      <option value="">Nenhum</option>
      {valor && !opcoes.has(valor) && <option value={valor}>Inválido · {valor}</option>}
      {[...opcoes].map(([id, r]) => <option key={id} value={id}>{nome(r)} · {id}</option>)}
    </select>
  </label>;
}

export function VinculosMapa({ indice, ponto, mudar, localizar, leitura }: {
  indice: IndiceMapa;
  leitura: boolean;
  ponto: ObjetoJson;
  mudar: (campos: Campos) => void;
  localizar?: (ponto: ObjetoJson) => void;
}) {
  const { projeto, ir } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const ficha = fichaDe(projeto.rascunho);
  const posicao = (lista: unknown, r: ObjetoJson) => Array.isArray(lista) ? lista.indexOf(r) : -1;
  const edicoes = registros(projeto.rascunho, 'edicoes');
  const cobertura = (r: ObjetoJson) => r.edicoes === undefined ? 'Todas as edições' :
    edicoes.filter(e => aplica(r, e)).map(nome).join(', ') || 'Edição indisponível';
  const capitulo = indice.porCapitulo.get(texto(ponto.capitulo));
  const passos = capitulo && indice.passos.get(capitulo);
  const adicionais = itens(ponto.passosRelacionados);
  const passosInvalidos = ponto.passosRelacionados !== undefined &&
    (!Array.isArray(ponto.passosRelacionados) || adicionais.length !== ponto.passosRelacionados.length);
  const spoiler = objetoOuVazio(ponto.spoiler);
  const abrirRoteiro = (id: string, passo?: string) => {
    const c = indice.porCapitulo.get(id);
    if (!c) return;
    const etapa = passo && indice.passos.get(c)?.get(passo);
    ir('/ficha/capitulos/' + posicao(ficha.capitulos, c) + (etapa ? '/passos/' + posicao(c.passos, etapa) : ''));
  };
  const metas = [...indice.porMeta].map(([id, meta]) => ({
    id, rotulo: nome(meta) + ' · ' + cobertura(meta),
    abrir: localizar && (() => ir('/ficha/conquistas/' + posicao(ficha.conquistas, meta))),
  }));
  const objetivos = indice.objetivos.filter(({ item }) => indice.porItem.get(texto(item.id)) === item).map(({ lista, item }) => ({
    id: texto(item.id), rotulo: (texto(item.texto) || nome(item)) + ' · ' + nome(lista) + ' · ' + cobertura(lista),
    abrir: localizar && (() => ir('/ficha/listas/' + posicao(ficha.listas, lista) + '/itens/' + posicao(lista.itens, item))),
  }));
  const destinos = indice.pontos.filter(v => v.ponto !== ponto && idMapa(v.ponto) !== idMapa(ponto)
    && indice.porPonto.get(idMapa(v.ponto)) === v.ponto).map(({ regiao, ponto: destino }) => ({
    id: idMapa(destino), rotulo: tituloMapa(destino) + ' · ' + tituloMapa(regiao), abrir: localizar && (() => localizar(destino)),
  }));
  return <>
    <Vinculos leitura={leitura} titulo="Conquistas" opcoes={metas} bruto={ponto.conquistas} mudar={conquistas => mudar({ conquistas })} />
    <Vinculos leitura={leitura} titulo="Itens" opcoes={objetivos} bruto={ponto.itens} mudar={itens => mudar({ itens })} />
    <details open>
      <summary>Roteiro</summary>
      <div className="bloco-campos">
        <fieldset disabled={leitura}><Seletor rotulo="Capítulo principal" valor={texto(ponto.capitulo)} opcoes={indice.porCapitulo} mudar={async id => {
          if ((ponto.passo !== undefined || ponto.passosRelacionados !== undefined && !id) &&
            !await pedirConfirmacao('Remover a etapa principal' + (!id ? ' e as etapas relacionadas' : '') + '?')) return;
          mudar({ capitulo: id || undefined, passo: undefined, ...(!id && { passosRelacionados: undefined }) });
        }} /></fieldset>
        {capitulo && <>
          <fieldset disabled={leitura}><Seletor rotulo="Etapa principal" valor={texto(ponto.passo)} opcoes={passos ?? new Map()} mudar={id => mudar({ passo: id || undefined })} /></fieldset>
          {localizar && <button onClick={() => abrirRoteiro(texto(capitulo.id), texto(ponto.passo))}>Abrir no roteiro</button>}
          {itens(capitulo.passos).some(v => !v.id) && <small>Para vincular uma etapa antiga, atribua um ID no roteiro.</small>}
        </>}
        {adicionais.map((ref, i) => {
          const c = indice.porCapitulo.get(texto(ref.capitulo));
          const etapa = c && indice.passos.get(c)?.get(texto(ref.passo));
          return <div className="linha-vinculo" key={chave(ref)}>
            {c && etapa ? localizar ? <button onClick={() => abrirRoteiro(texto(c.id), texto(etapa.id))}>{nome(c)} · {nome(etapa)}</button>
              : <small>{nome(c)} · {nome(etapa)}</small>
              : <small className="texto-erro">Etapa inválida · {texto(ref.capitulo)} / {texto(ref.passo)}</small>}
            {!leitura && !passosInvalidos && <button onClick={() => mudar({ passosRelacionados: adicionais.filter((_, n) => n !== i) })}>Remover</button>}
          </div>;
        })}
        {!leitura && !passosInvalidos && capitulo && <select aria-label="Adicionar etapa relacionada" value="" onChange={e => {
          const [capitulo, passo] = e.currentTarget.value.split('/');
          mudar({ passosRelacionados: [...adicionais, { capitulo, passo }] });
        }}>
          <option value="">Adicionar etapa relacionada</option>
          {[...indice.porCapitulo].flatMap(([id, c]) => [...(indice.passos.get(c) ?? [])]
            .filter(([passo]) => !(id === ponto.capitulo && passo === ponto.passo)
              && !adicionais.some(v => v.capitulo === id && v.passo === passo))
            .map(([passo, etapa]) => <option key={id + '/' + passo} value={id + '/' + passo}>{nome(c)} · {nome(etapa)}</option>))}
        </select>}
      </div>
    </details>
    <Vinculos leitura={leitura} titulo="Destinos no mapa" opcoes={destinos} bruto={ponto.destinosNoMapa} mudar={destinosNoMapa => mudar({ destinosNoMapa })} />
    <fieldset disabled={leitura} className="bloco-campos"><label className="check"><input type="checkbox" checked={ponto.spoiler != null}
      onChange={e => mudar({ spoiler: e.currentTarget.checked ? { revelar_na_etapa: '', texto: '' } : null })} /> Spoiler</label>
    {ponto.spoiler != null && <>
      <Seletor rotulo="Revelar no capítulo" valor={texto(spoiler.revelar_na_etapa)} opcoes={indice.porCapitulo}
        mudar={id => mudar({ spoiler: { ...spoiler, revelar_na_etapa: id } })} />
      <label>Mensagem<textarea value={texto(spoiler.texto)} onChange={e => mudar({ spoiler: { ...spoiler, texto: e.currentTarget.value } })} /></label>
    </>}</fieldset>
  </>;
}
