import { useState } from 'react';
import { colecoesOficiais } from '../contrato-dos-guias/catalogo.ts';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehIdentificador, ehVersao, ehLinkHttps } from '../validacao-do-guia-online.ts';
import { alterarCampos, alterarGeral, erroEstimativa, fichaDe, ids, itens, objetoOuVazio, texto, type Campos } from '../editorial/editores.ts';
import { identificarGuia } from '../editorial/projeto.ts';
import type { EditorProps } from './edicao.tsx';

function Previa({ url, vertical }: { url: string; vertical: boolean }) {
  const [mostrar, setMostrar] = useState(false);
  const [falhou, setFalhou] = useState(false);
  if (!url) return null;
  if (!ehMidiaDeGuiaOficial(url)) return <small className="texto-erro">Confira o endereço oficial da imagem.</small>;
  return <div className="previa">
    <button type="button" className="botao" onClick={() => setMostrar(!mostrar)}>{mostrar ? 'Ocultar prévia' : 'Carregar prévia'}</button>
    {mostrar && (falhou ? <small>Imagem indisponível.</small> :
      <img className={vertical ? 'vertical' : 'panorama'} src={url} referrerPolicy="no-referrer" alt={vertical ? 'Capa' : 'Arte panorâmica'} onError={() => setFalhou(true)} />)}
  </div>;
}

export function Geral({ projeto, alterar, podeImportar, ocupado, importarCatalogo, importarMapa }: EditorProps) {
  const { guia, catalogo, mapa } = projeto.rascunho;
  const ficha = fichaDe(projeto.rascunho);
  const resumo = objetoOuVazio(catalogo?.ficha);
  const estimativas = objetoOuVazio(catalogo?.estimativas);
  const fonte = objetoOuVazio(resumo.fonteDaDificuldade);
  const mudar = (alvo: 'catalogo' | 'ficha' | 'resumo', campos: Campos) => alterar(alterarGeral(projeto, alvo, campos));
  const [id, setId] = useState<string>();
  const idFixo = !!projeto.original || !!mapa || !catalogo;
  const versao = texto(catalogo?.versao ?? guia.versao);
  const info = itens(ficha.informacoes);
  const sobre = ids(ficha.sobrePlatina);

  function estimativa(campo: string, titulo: string, limite: number) {
    const atual = objetoOuVazio(estimativas[campo]);
    const erro = erroEstimativa(atual, limite);
    return <div>
      <h3>{titulo}</h3>
      <div className="linha-campos">
        {['minimo', 'maximo'].map(chave => <label key={chave}>{chave === 'minimo' ? 'Mínimo' : 'Máximo opcional'}
          <input type="number" min="0" max={limite} step="any" value={typeof atual[chave] === 'number' ? String(atual[chave]) : ''}
            aria-invalid={!!erro} onChange={evento => {
              const campoAtual = evento.currentTarget;
              const valor = campoAtual.value === '' ? undefined : campoAtual.valueAsNumber;
              mudar('catalogo', { estimativas: { ...estimativas, [campo]: alterarCampos(atual, { [chave]: valor }) } });
            }} />
        </label>)}
      </div>
      {erro && <small className="texto-erro">{erro}</small>}
    </div>;
  }

  return <div className="campos-editor">
    {catalogo && <label>Nome do jogo<input value={texto(catalogo.titulo)} onChange={e => mudar('catalogo', { titulo: e.currentTarget.value })} />
      {!texto(catalogo.titulo).trim() && <small className="texto-erro">Informe o nome do jogo.</small>}
    </label>}
    <div className="linha-campos">
      <label>Identificador {idFixo && '· protegido'}
        <input value={id ?? texto(catalogo?.id ?? identificarGuia(projeto))} readOnly={idFixo} maxLength={100}
          onChange={e => {
            const valor = e.currentTarget.value;
            setId(valor);
            if (ehIdentificador(valor)) mudar('catalogo', { id: valor });
          }} onBlur={() => setId(undefined)} />
        {id !== undefined && !ehIdentificador(id) && <small className="texto-erro">Use letras minúsculas, números e hífens entre segmentos.</small>}
      </label>
      <label data-campo="versao">Revisão do guia<input value={versao} readOnly={!catalogo} placeholder="A definir pelo catálogo"
        onChange={e => mudar('catalogo', { versao: e.currentTarget.value })} />
        {catalogo && !ehVersao(versao) && <small className="texto-erro">Use três números separados por pontos, como 1.0.1.</small>}
      </label>
    </div>
    {catalogo && <label>Resumo no catálogo<textarea value={texto(resumo.resumo)} rows={2} onChange={e => mudar('resumo', { resumo: e.currentTarget.value })} />
      {!texto(resumo.resumo).trim() && <small className="dica">Resumo pendente</small>}
    </label>}
    <label data-campo="descricao">Descrição do guia<textarea value={texto(ficha.descricao)} rows={4} onChange={e => mudar('ficha', { descricao: e.currentTarget.value })} />
      {!texto(ficha.descricao).trim() && <small className="dica">Descrição pendente</small>}
    </label>
    {catalogo && <>
      <details open>
        <summary>Estimativas e perdíveis</summary>
        <div className="bloco-campos">
          <div className="linha-campos">{estimativa('dificuldade', 'Dificuldade · até 10', 10)}{estimativa('tempo', 'Tempo em horas · até 10.000', 10000)}</div>
          <label>Há conquistas perdíveis?
            <select value={typeof catalogo.semPerdiveis === 'boolean' ? String(catalogo.semPerdiveis) : ''}
              onChange={e => mudar('catalogo', { semPerdiveis: e.currentTarget.value === 'true' })}>
              <option value="" disabled>A definir</option><option value="false">Sim</option><option value="true">Não</option>
            </select>
          </label>
          <div className="linha-campos">
            {['nome', 'url'].map(chave => <label key={chave}>{chave === 'nome' ? 'Fonte da dificuldade' : 'Endereço da fonte'}
              <input value={texto(fonte[chave])} placeholder={chave === 'url' ? 'https://' : 'Opcional'} onChange={e => {
                const nova = alterarCampos(fonte, { [chave]: e.currentTarget.value || undefined });
                mudar('resumo', { fonteDaDificuldade: Object.keys(nova).length ? nova : undefined });
              }} />
            </label>)}
          </div>
          {resumo.fonteDaDificuldade !== undefined && (!texto(fonte.nome).trim() || !ehLinkHttps(fonte.url)) && <small className="texto-erro">Informe o nome e o endereço HTTPS da fonte.</small>}
        </div>
      </details>
      <details>
        <summary>Catálogo e descoberta</summary>
        <div className="bloco-campos">
          <label>Coleção<select value={texto(resumo.colecao)} onChange={e => mudar('resumo', { colecao: e.currentTarget.value || undefined })}>
            <option value="">Sem coleção</option>{colecoesOficiais.map(c => <option key={c} value={c}>{c}</option>)}
          </select></label>
          <label className="check"><input type="checkbox" checked={resumo.destaque === true} onChange={e => mudar('resumo', { destaque: e.currentTarget.checked || undefined })} />Incluir no carrossel de destaques</label>
          <label>Plataformas de busca<textarea rows={3} value={ids(resumo.plataformasDeBusca).join('\n')} onChange={e => {
            const valor = e.currentTarget.value;
            mudar('resumo', { plataformasDeBusca: valor ? valor.split('\n') : undefined });
          }} />
            {ids(resumo.plataformasDeBusca).some(p => !p.trim()) && <small className="texto-erro">Remova linhas em branco.</small>}
          </label>
          <p className="dica">Use um nome por linha, como Xbox Series X|S. As famílias são definidas pelas edições.</p>
        </div>
      </details>
    </>}
    <details>
      <summary>Sobre a platina e informações do jogo</summary>
      <div className="bloco-campos">
        {sobre.map((paragrafo, i) => <div className="linha-acao" key={i}>
          <label>Parágrafo {i + 1}<textarea rows={2} value={paragrafo} onChange={e => mudar('ficha', { sobrePlatina: sobre.map((p, j) => i === j ? e.currentTarget.value : p) })} /></label>
          <button className="botao" onClick={() => mudar('ficha', { sobrePlatina: sobre.length === 1 ? undefined : sobre.filter((_, j) => i !== j) })}>Remover</button>
        </div>)}
        <button className="botao" onClick={() => mudar('ficha', { sobrePlatina: [...sobre, ''] })}>Adicionar parágrafo sobre a platina</button>
        {info.map((item, i) => <div className="bloco-campos" key={i}>
          <label>Título da informação<input value={texto(item.titulo)} onChange={e => mudar('ficha', { informacoes: info.map(r => r === item ? { ...r, titulo: e.currentTarget.value } : r) })} /></label>
          <label>Texto<textarea rows={2} value={texto(item.texto)} onChange={e => mudar('ficha', { informacoes: info.map(r => r === item ? { ...r, texto: e.currentTarget.value } : r) })} /></label>
          <button className="botao" onClick={() => mudar('ficha', { informacoes: info.filter(r => r !== item) })}>Remover informação</button>
        </div>)}
        <button className="botao" onClick={() => mudar('ficha', { informacoes: [...info, { titulo: '', texto: '' }] })}>Adicionar informação</button>
      </div>
    </details>
    <details>
      <summary>Capa vertical e arte panorâmica</summary>
      <div className="bloco-campos">
        <p className="dica">O catálogo tem prioridade sobre a ficha. A prévia consulta o endereço informado pela internet.</p>
        {(['capa', 'arte'] as const).map(campo => {
          const chave = campo === 'capa' ? 'imagem' : 'arte';
          const url = texto(resumo[chave] ?? ficha[campo]);
          return <div key={campo} className="bloco-campos">
            <h3>{campo === 'capa' ? 'Capa vertical' : 'Arte panorâmica'}</h3>
            {catalogo && <label>Endereço no catálogo<input value={texto(resumo[chave])} onChange={e => mudar('resumo', { [chave]: e.currentTarget.value || undefined })} /></label>}
            <label>Endereço na ficha<input value={texto(ficha[campo])} onChange={e => mudar('ficha', { [campo]: e.currentTarget.value || undefined })} /></label>
            <Previa key={url} url={url} vertical={campo === 'capa'} />
          </div>;
        })}
      </div>
    </details>
    <details id="arquivos" open={!catalogo || !!catalogo.mapa && !mapa}>
      <summary>Arquivos do guia</summary>
      <ul className="arquivos-lista">
        <li><div><strong>Ficha oficial</strong><small>{projeto.origem?.guia ?? 'Criada neste projeto'}</small></div></li>
        <li><div><strong>Entrada do catálogo</strong><small>{projeto.origem?.catalogo ?? (catalogo ? 'Incluída no projeto' : 'Aguardando importação')}</small></div>
          {!catalogo && <button className="botao" onClick={importarCatalogo} disabled={!podeImportar || ocupado}>Adicionar catálogo</button>}</li>
        <li><div><strong>Mapa</strong><small>{projeto.origem?.mapa ?? (mapa ? 'Incluído no projeto' : catalogo?.mapa ? 'Anunciado no catálogo' : 'Opcional')}</small></div>
          {!mapa && <button className="botao" onClick={importarMapa} disabled={!podeImportar || ocupado}>Adicionar mapa</button>}</li>
      </ul>
    </details>
  </div>;
}
