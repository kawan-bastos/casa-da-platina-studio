import { usarConfirmacao } from './dialogo.tsx';
import { useState } from 'react';
import { CampoImagem } from './imagem.tsx';
import { alterarCampos, aplica, chaves, guardarRegistro, verificarChaves, graus, ids, itens, listasCompativeis, nome, objetoOuVazio, passosDoCapitulo, plataformas, problemaDaConquista, texto, type Campos } from '../editorial/editores.ts';
import type { Json, ObjetoJson } from '../editorial/json.ts';

type Propriedades = {
  ficha: ObjetoJson;
  item: ObjetoJson;
  original?: ObjetoJson;
  mudar: (campos: Campos) => void;
};

export function Opcoes({ registros }: { registros: ObjetoJson[] }) {
  return registros.map(r => <option key={texto(r.id)} value={texto(r.id)}>{nome(r)} · {texto(r.id)}</option>);
}

function Vinculos({ titulo, opcoes, valor, mudar, abrir }: {
  titulo: string;
  opcoes: ObjetoJson[];
  valor: Json | undefined;
  mudar: (valor: string[] | undefined) => void;
  abrir?: (lista: ObjetoJson) => void;
}) {
  const atuais = ids(valor);
  const pedirConfirmacao = usarConfirmacao();
  const invalidos = atuais.filter(id => !opcoes.some(r => r.id === id));
  return <details>
    <summary>{titulo} ({atuais.length})</summary>
    <div className="vinculos">
      {!opcoes.length && <small>Nenhuma opção disponível.</small>}
      {opcoes.map(r => {
        const id = texto(r.id);
        return <div className="linha-acao" key={id}><label className="check" title={id}>
          <input type="checkbox" checked={atuais.includes(id)} onChange={async e => {
            const nova = e.currentTarget.checked ? [...atuais, id] : atuais.filter(v => v !== id);
            if (titulo === 'Passos do capítulo' && atuais[0] && nova[0] !== atuais[0] &&
              !await pedirConfirmacao('A mudança altera o destino de “Ver no roteiro”. Continuar?')) return;
            mudar(nova.length ? nova : undefined);
          }} />{nome(r)}
        </label>
          {abrir && atuais.includes(id) && <button className="botao" onClick={() => abrir(r)}>Abrir lista</button>}
        </div>;
      })}
      {invalidos.map(id => <div key={id} className="linha-acao"><small className="texto-erro">Vínculo incompatível · {id}</small>
        <button className="botao" onClick={async () => {
          const nova = atuais.filter(v => v !== id);
          if (titulo === 'Passos do capítulo' && atuais[0] === id &&
            !await pedirConfirmacao('A mudança altera o destino de “Ver no roteiro”. Continuar?')) return;
          mudar(nova.length ? nova : undefined);
        }}>Desvincular</button></div>)}
    </div>
  </details>;
}

export function Conquista({ ficha, item, original, mudar, abrirChecklist, locais }: Propriedades & {
  locais: ReadonlySet<string>;
  abrirChecklist: (lista: ObjetoJson) => void;
}) {
  const edicoes = itens(ficha.edicoes);
  const aplicaveis = edicoes.filter(e => aplica(item, e));
  const capitulos = itens(ficha.capitulos);
  const passos = passosDoCapitulo(ficha, item);
  const problema = problemaDaConquista(ficha, item, undefined, locais);
  const trofeu = edicoes.filter(e => e.platina === item.id);
  const steam = aplicaveis.filter(e => e.plataforma === 'steam');
  return <>
    {problema && <p className="texto-erro" role="status">{problema}</p>}
    {original && <p className="dica">Preserve o significado do objetivo publicado. Para outro objetivo, duplique a conquista.</p>}
    <label data-campo="descricao">Descrição<textarea rows={3} value={texto(item.descricao)} onChange={e => mudar({ descricao: e.currentTarget.value })} /></label>
    <label className="check"><input type="checkbox" checked={item.oculta === true} onChange={e => mudar({ oculta: e.currentTarget.checked })} />Conquista oculta</label>
    <div className="linha-campos">
      <label data-campo="expansao">Expansão<select value={texto(item.expansao)} onChange={e => mudar({ expansao: e.currentTarget.value || undefined })}>
        <option value="">Jogo base</option><Opcoes registros={itens(ficha.expansoes)} />
      </select></label>
      <label data-campo="capitulo">Capítulo<select value={texto(item.capitulo)} onChange={e => mudar({ capitulo: e.currentTarget.value || undefined })}>
        <option value="">Pendente</option><Opcoes registros={capitulos} />
      </select></label>
    </div>
    {!capitulos.length && <p className="dica">Vincule o capítulo quando o roteiro estiver disponível. O rascunho pode ser salvo agora.</p>}
    <details open data-campo="edicoes">
      <summary>Edições · {item.edicoes === undefined ? 'Todas, inclusive futuras' : aplicaveis.length + ' selecionadas'}</summary>
      <div className="vinculos">
        <label className="check"><input type="checkbox" checked={item.edicoes === undefined} onChange={e =>
          mudar({ edicoes: e.currentTarget.checked ? undefined : edicoes.map(r => r.id) })} />Todas as edições</label>
        {edicoes.map(r => {
          const id = texto(r.id);
          return <label key={id} className="check"><input type="checkbox" checked={aplica(item, r)}
            onChange={e => {
              const atuais = item.edicoes === undefined ? edicoes.map(r => texto(r.id)) : ids(item.edicoes);
              mudar({ edicoes: e.currentTarget.checked ? [...atuais, id] : atuais.filter(v => v !== id) });
            }} />{nome(r)}</label>;
        })}
        {ids(item.edicoes).filter(id => !edicoes.some(r => r.id === id)).map(id =>
          <button key={id} className="botao" onClick={() => mudar({ edicoes: ids(item.edicoes).filter(v => v !== id) })}>Desvincular edição inexistente · {id}</button>)}
      </div>
    </details>
    {itens(capitulos.find(c => c.id === item.capitulo)?.passos).some(p => !p.id) &&
      <p className="dica">Apenas os passos com identificador podem ser vinculados.</p>}
    <Vinculos titulo="Passos do capítulo" opcoes={passos} valor={item.passos} mudar={passos => mudar({ passos })} />
    {!!ids(item.passos).length && <p className="dica">“Ver no roteiro” abre a primeira etapa vinculada. O cartão aparece na última. Ordem atual · {ids(item.passos).map(id => texto(passos.find(p => p.id === id)?.titulo) || id).join(' → ')}</p>}
    <Vinculos titulo="Listas compatíveis com as edições" opcoes={listasCompativeis(ficha, item)} valor={item.listas}
      abrir={abrirChecklist} mudar={listas => mudar({ listas })} />
    <div className="linha-campos">
      <label>Grau PlayStation<select value={texto(item.grau)} onChange={e => mudar({ grau: e.currentTarget.value || undefined })}>
        <option value="">Sem grau</option>{graus.map(g => <option key={g}>{g}</option>)}
      </select></label>
      <label>Gamerscore Xbox<input type="number" min="1" step="1" value={typeof item.gamerscore === 'number' ? String(item.gamerscore) : ''}
        onChange={e => mudar({ gamerscore: e.currentTarget.value ? e.currentTarget.valueAsNumber : undefined })} /></label>
    </div>
    <div data-campo="icone"><CampoImagem rotulo="Ícone da conquista" classe="icone" referencia={texto(item.icone)}
      mudar={(ref, p) => guardarRegistro(p, 'conquistas', item, { icone: ref || undefined })} /></div>
    {trofeu.length > 0 && <p className="dica">Platina de {trofeu.map(nome).join(', ')}</p>}
    {steam.map(e => <p key={texto(e.id)} className="dica">{nome(e)} · {verificarChaves(e)(texto(item.id)) ?? texto(chaves(e)[texto(item.id)])}</p>)}
  </>;
}

function Steam({ ficha, item, original, mudar }: Propriedades) {
  const [pendentes, setPendentes] = useState(false);
  const steam = objetoOuVazio(item.steam);
  const metas = itens(ficha.conquistas).filter(m => aplica(m, item));
  const mapa = chaves(item);
  const erroChave = verificarChaves(item);
  const faltam = metas.filter(m => erroChave(texto(m.id)));
  const aplicaveis = new Set(metas.map(m => m.id));
  const sobras = Object.keys(mapa).filter(id => !aplicaveis.has(id));
  const appId = steam.appId;
  const mudarChave = (id: string, chave: string) => mudar({ steam: {
    ...steam, conquistas: alterarCampos(mapa, { [id]: chave || undefined }),
  } });
  return <div className="bloco-campos">
    <label data-campo="steam">AppID Steam {original?.steam && '· protegido'}
      <input type="number" min="1" max="4294967295" step="1" readOnly={!!original?.steam}
        value={typeof appId === 'number' ? String(appId) : ''} onChange={e => mudar({ steam: alterarCampos(steam, {
          appId: e.currentTarget.value ? e.currentTarget.valueAsNumber : undefined, conquistas: mapa,
        }) })} />
    </label>
    {(item.steam !== undefined || metas.length > 0) && (!Number.isInteger(appId) || Number(appId) <= 0 || Number(appId) > 4294967295) &&
      <small className="texto-erro">Informe um AppID inteiro de 1 a 4.294.967.295.</small>}
    <div className="cabecalho-lista"><h3>Chaves oficiais · {metas.length - faltam.length}/{metas.length}</h3>
      <label className="check"><input type="checkbox" checked={pendentes} onChange={e => setPendentes(e.currentTarget.checked)} />Só pendentes</label>
    </div>
    <p className="dica">Use a chave oficial com a capitalização original. Cada edição tem seu próprio conjunto.</p>
    <div className="chaves-steam">
      {(pendentes ? faltam : metas).map(m => {
        const id = texto(m.id);
        const erro = erroChave(id);
        return <label key={id}>{nome(m)} · {id}
          <input value={texto(mapa[id])} readOnly={!!original && Object.hasOwn(chaves(original), id)}
            aria-invalid={!!erro} onChange={e => mudarChave(id, e.currentTarget.value)} />
          {erro && <small className="texto-erro">{erro}</small>}
        </label>;
      })}
      {sobras.map(id => <div key={id} className="linha-acao"><small className="texto-erro">Fora da edição · {id}</small>
        <button className="botao" onClick={() => mudarChave(id, '')}>Desvincular</button></div>)}
    </div>
    {item.steam !== undefined && !original?.steam && !Object.keys(mapa).length &&
      <button className="botao" onClick={() => mudar({ steam: undefined })}>Remover integração Steam</button>}
  </div>;
}

export function Edicao(props: Propriedades) {
  const { ficha, item, original, mudar } = props;
  const metas = itens(ficha.conquistas).filter(m => aplica(m, item));
  return <>
    <label data-campo="plataforma">Plataforma<select value={texto(item.plataforma)} disabled={!!original} onChange={e => mudar({ plataforma: e.currentTarget.value })}>
      {Object.entries(plataformas).map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}
    </select></label>
    {(item.plataforma === 'playstation' || item.platina !== undefined) && <label data-campo="platina">Meta de platina do jogo base
      <select value={texto(item.platina)} disabled={!!original?.platina} onChange={e => mudar({ platina: e.currentTarget.value || undefined })}>
        <option value="">Sem meta de platina</option><Opcoes registros={metas.filter(m => !m.expansao)} />
      </select></label>}
    {item.plataforma === 'steam' ? <Steam {...props} /> : <details open>
      <summary>Conquistas aplicáveis ({metas.length})</summary>
      <ul className="referencias">{metas.map(m => <li key={texto(m.id)}>{nome(m)} · {texto(m.id)}</li>)}</ul>
    </details>}
  </>;
}
