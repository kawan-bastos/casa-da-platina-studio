import { useState } from 'react';
import { ehTexto, temTextos } from '../validacao-do-guia-online.ts';
import { itens, texto } from '../editorial/editores.ts';
import { alterarPreparacao, chave, duplicarBloco, guardarBloco, moverBloco, preparacaoDe, type Grupo } from '../editorial/preparacao.ts';
import type { EditorProps } from './edicao.tsx';
import { BotoesDeOrdem, Ordenacao, TextosOrdenados } from './ordenacao.tsx';
import { Dialogo } from './dialogo.tsx';

export function Preparacao({ projeto, alterar, caminho }: EditorProps & { caminho?: string }) {
  const dados = preparacaoDe(projeto);
  const [grupo, escolher] = useState<Grupo>(caminho?.includes('/plano') ? 'plano' : 'blocos');
  const [alvos, selecionar] = useState<Partial<Record<Grupo, number>>>(() => {
    const alvo = itens(dados[grupo])[Number(caminho?.split('/')[4]) || 0];
    return alvo ? { [grupo]: chave(alvo) } : {};
  });
  const [remover, confirmar] = useState(false);
  const lista = itens(dados[grupo]);
  const bloco = lista.find(b => chave(b) === alvos[grupo]) ?? lista[0];
  const indice = lista.indexOf(bloco);
  const plano = grupo === 'plano';
  const escolherBloco = (b: typeof bloco) => selecionar({ ...alvos, [grupo]: chave(b) });
  function incluir(novo: typeof projeto) {
    alterar(novo);
    escolherBloco(itens(preparacaoDe(novo)[grupo]).at(-1)!);
  }
  const ordem = { total: lista.length, indice, mover: (de: number, para: number) => {
    alterar(moverBloco(projeto, grupo, de, para));
    escolherBloco(bloco);
  } };

  return <div className="preparo campos-editor">
    <label data-campo="aviso">Aviso inicial
      <textarea rows={3} value={texto(dados.aviso)} aria-invalid={!ehTexto(dados.aviso)}
        onChange={e => alterar(alterarPreparacao(projeto, { aviso: e.currentTarget.value }))} />
    </label>
    {!ehTexto(dados.aviso) && <small className="texto-erro">Informe o aviso que abre a preparação.</small>}
    <div className="acoes-lista">
      <button className="botao" aria-pressed={!plano} onClick={() => escolher('blocos')}>Recomendações e acompanhamento ({itens(dados.blocos).length})</button>
      <button className="botao" aria-pressed={plano} onClick={() => escolher('plano')}>Plano de ação ({itens(dados.plano).length})</button>
    </div>
    <div className="grade-preparo">
      <section className="lista-editor">
        <div className="cabecalho-lista">
          <h3>{plano ? 'Ordem recomendada' : 'Blocos'}</h3>
          <button className="botao principal" onClick={() => {
            incluir(guardarBloco(projeto, grupo, undefined, {}));
          }}>{plano ? 'Nova ação' : 'Novo bloco'}</button>
        </div>
        <div className="registros">
          <Ordenacao {...ordem}>{linha => lista.map((b, i) => linha(i, <button className="registro" aria-current={i === indice} onClick={() => escolherBloco(b)}>
            <strong>{i + 1}. {texto(b.titulo) || 'Sem título'}</strong>
            <small>{b.grupo === 'acompanhamento' ? 'Acompanhamento' : plano ? 'Ação' : 'Recomendação'}
              {(!ehTexto(b.titulo) || !temTextos(b.paragrafos)) && ' · Pendente'}</small>
          </button>, chave(b)))}</Ordenacao>
        </div>
      </section>
      {bloco ? <section className="propriedades campos-editor" key={chave(bloco)}>
        <label data-campo="titulo">Título<input value={texto(bloco.titulo)} aria-invalid={!ehTexto(bloco.titulo)}
          onChange={e => alterar(guardarBloco(projeto, grupo, bloco, { titulo: e.currentTarget.value }))} /></label>
        {!plano && <label>Exibição<select value={texto(bloco.grupo)}
          onChange={e => alterar(guardarBloco(projeto, grupo, bloco, { grupo: e.currentTarget.value || undefined }))}>
          <option value="">Recomendações iniciais</option>
          <option value="acompanhamento">Orientações de acompanhamento</option>
        </select></label>}
        <div data-campo="paragrafos">
          {!temTextos(bloco.paragrafos) && <small className="texto-erro">Preencha ao menos um parágrafo e revise os campos vazios.</small>}
          <TextosOrdenados valor={bloco.paragrafos} rotulo="Parágrafo"
            mudar={paragrafos => alterar(guardarBloco(projeto, grupo, bloco, { paragrafos }))} />
        </div>
        <div className="acoes-lista">
          <BotoesDeOrdem {...ordem} />
          <button className="botao" onClick={() => {
            incluir(duplicarBloco(projeto, grupo, bloco));
          }}>Duplicar</button>
          <button className="botao" onClick={() => confirmar(true)}>Remover {plano ? 'ação' : 'bloco'}</button>
        </div>
      </section> : <p className="dica">{plano ? 'O plano é opcional. Sem ações, o aplicativo define a ordem inicial.' : 'Adicione recomendações ou orientações de acompanhamento.'}</p>}
    </div>
    {remover && bloco && <Dialogo titulo={plano ? 'Remover ação?' : 'Remover bloco?'} fechar={() => confirmar(false)}>
      <p>{texto(bloco.titulo)}</p>
      <div className="acoes-dialogo">
        <button className="botao" onClick={() => confirmar(false)}>Cancelar</button>
        <button className="botao principal" onClick={() => {
          alterar(guardarBloco(projeto, grupo, bloco));
          confirmar(false);
        }}>Remover</button>
      </div>
    </Dialogo>}
  </div>;
}
