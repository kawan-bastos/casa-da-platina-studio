import { useState } from 'react';
import { gruposDeFontesDaFicha } from '../contrato-dos-guias/ficha.ts';
import { alterarCampos, alterarGeral, fichaDe, objetoOuVazio, texto, type Campos } from '../editorial/editores.ts';
import { objeto, type Json } from '../editorial/json.ts';
import { mover } from '../editorial/preparacao.ts';
import { enderecoDeFonte, repeticoes } from '../editorial/referencias.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { ehTexto } from '../validacao-do-guia-online.ts';
import { Dialogo, usarConfirmacao } from './dialogo.tsx';
import { usarMidias } from './imagem.tsx';
import { BotoesDeOrdem, TextosOrdenados } from './ordenacao.tsx';

const grupos = { conquistas: 'Conquistas', roteiro: 'Roteiro', jogo: 'Informações do jogo' };

function OpcoesDeGrupo() {
  return <>{gruposDeFontesDaFicha.map(g => <option key={g} value={g}>{grupos[g]}</option>)}</>;
}

function ListaDeFontes({ caminho }: { caminho?: string }) {
  const { projeto, alterar } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const ficha = fichaDe(projeto.rascunho);
  const fontes = Array.isArray(ficha.fontes) ? ficha.fontes : [];
  const [busca, buscar] = useState('');
  const [grupo, filtrar] = useState('');
  const [posicao, selecionar] = useState(Number(caminho?.split('/')[3]) || 0);
  const indice = Math.max(0, Math.min(posicao, fontes.length - 1));
  const fonte = objetoOuVazio(fontes[indice]);
  const repetidas = repeticoes(fontes, f => objeto(f) ? enderecoDeFonte(f.endereco) : undefined);
  const visiveis = fontes.map((item, i) => ({ item: objetoOuVazio(item), i })).filter(({ item }) =>
    (!grupo || (grupo === '*' ? !item.grupo : item.grupo === grupo)) &&
    normalizar([item.titulo, item.endereco, item.provedor].map(texto).join(' ')).includes(normalizar(busca.trim())));

  function guardar(lista: Json[], i = indice) {
    alterar(alterarGeral(projeto, 'ficha', { fontes: lista.length ? lista : undefined }));
    selecionar(i);
  }
  function incluir(item: Json) {
    buscar('');
    filtrar('');
    guardar([...fontes, item], fontes.length);
  }
  function mudar(campos: Campos) {
    guardar(fontes.map((item, i) => i === indice ? alterarCampos(fonte, campos) : item));
  }

  return <div className="colecoes" data-campo="fontes">
    <section className="lista-editor">
      <div className="cabecalho-lista">
        <small>{visiveis.length} de {fontes.length} fontes</small>
        <button className="botao principal" onClick={() => incluir({ titulo: '', endereco: '', ...(grupo && grupo !== '*' && { grupo }) })}>Nova fonte</button>
      </div>
      <input type="search" aria-label="Pesquisar fontes" placeholder="Buscar título, provedor ou endereço" value={busca} onChange={e => buscar(e.currentTarget.value)} />
      <select aria-label="Filtrar por grupo" value={grupo} onChange={e => filtrar(e.currentTarget.value)}>
        <option value="">Todos os grupos</option><option value="*">Sem grupo</option><OpcoesDeGrupo />
      </select>
      <div className="registros">
        {visiveis.map(({ item, i }) => <button key={i} className="registro" aria-current={i === indice} onClick={() => selecionar(i)}>
          <strong>{texto(item.titulo) || 'Título pendente'}</strong>
          <small>{[texto(item.provedor), texto(item.grupo), texto(item.endereco)].filter(Boolean).join(' · ')}</small>
          {repetidas.has(i) && <small className="detalhes-registro">Endereço repetido</small>}
          {!enderecoDeFonte(item.endereco) && <small className="texto-erro">Confira o endereço HTTPS</small>}
        </button>)}
      </div>
    </section>
    {fontes.length > 0 && <section className="propriedades campos-editor">
      <h3>Fonte {indice + 1}</h3>
      {objeto(fontes[indice]) ? <>
        <label>Título<input value={texto(fonte.titulo)} aria-invalid={!ehTexto(fonte.titulo)} onChange={e => mudar({ titulo: e.currentTarget.value })} /></label>
        <label>Endereço HTTPS<input type="url" value={texto(fonte.endereco)} aria-invalid={!enderecoDeFonte(fonte.endereco)}
          onChange={e => mudar({ endereco: e.currentTarget.value })} /></label>
        <label>Provedor ou responsável<input value={texto(fonte.provedor)} placeholder="Opcional" onChange={e => mudar({ provedor: e.currentTarget.value || undefined })} /></label>
        <label>Grupo<select value={texto(fonte.grupo)} onChange={e => mudar({ grupo: e.currentTarget.value || undefined })}>
          <option value="">Sem grupo</option><OpcoesDeGrupo />
        </select></label>
        {repetidas.has(indice) && <small>Confira o contexto de cada citação. O mesmo endereço pode servir a grupos diferentes.</small>}
        {visiveis.every(v => v.i !== indice) && <small>A fonte selecionada está fora do filtro atual.</small>}
      </> : <small className="texto-erro">Registro importado fora do formato oficial.</small>}
      <div className="acoes-lista">
        <BotoesDeOrdem total={fontes.length} indice={indice} mover={(de, para) => guardar(mover(fontes, de, para), para)} />
        <button className="botao" disabled={!objeto(fontes[indice])} onClick={() => incluir({ ...fonte })}>Duplicar</button>
        <button className="botao" onClick={async () => {
          if (await pedirConfirmacao('Remover esta fonte?')) guardar(fontes.filter((_, i) => i !== indice), Math.max(0, indice - 1));
        }}>Remover</button>
      </div>
    </section>}
  </div>;
}

function ComporCredito({ incluir, fechar }: { incluir: (texto: string) => void; fechar: () => void }) {
  const campos = ['Autor ou responsável', 'Origem', 'Crédito exigido', 'Atribuição', 'Autorização ou licença'];
  const [valores, preencher] = useState<string[]>([]);
  const credito = valores.map((v, i) => v.trim() && campos[i] + ' — ' + v.trim()).filter(Boolean).join(' · ');
  return <Dialogo titulo="Compor crédito de mídia" fechar={fechar}>
    <div className="formulario-dialogo">
      {campos.map((campo, i) => <label key={campo}>{campo}
        <input value={valores[i] ?? ''} onChange={e => {
          const copia = valores.slice();
          copia[i] = e.currentTarget.value;
          preencher(copia);
        }} />
      </label>)}
      <small>Texto incluído na ficha</small>
      <p>{credito || 'Preencha os campos aplicáveis.'}</p>
      <div className="acoes-dialogo">
        <button className="botao" onClick={fechar}>Cancelar</button>
        <button className="botao principal" disabled={!credito} onClick={() => { incluir(credito); fechar(); }}>Adicionar crédito</button>
      </div>
    </div>
  </Dialogo>;
}

function Creditos() {
  const { projeto, alterar } = usarMidias();
  const [compor, abrir] = useState(false);
  const creditos = fichaDe(projeto.rascunho).creditosDeMidia;
  const guardar = (lista: Json[]) => alterar(alterarGeral(projeto, 'ficha', { creditosDeMidia: lista.length ? lista : undefined }));
  return <section className="campos-editor" data-campo="creditosDeMidia">
    <p className="dica">Cada crédito é um texto da ficha. Inclua a atribuição exigida e registre apenas informações de licença confirmadas.</p>
    <button className="botao" onClick={() => abrir(true)}>Compor crédito</button>
    <TextosOrdenados valor={creditos} rotulo="Crédito" mudar={guardar} />
    {compor && <ComporCredito fechar={() => abrir(false)} incluir={v => guardar([...(Array.isArray(creditos) ? creditos : []), v])} />}
  </section>;
}

function Conferencia() {
  const { projeto, alterar } = usarMidias();
  const validacao = objetoOuVazio(fichaDe(projeto.rascunho).validacao);
  const notas = projeto.conferencia ?? {};
  return <section className="campos-editor" data-campo="validacao">
    <h3>Conferência editorial na ficha</h3>
    <p className="dica">Registre o que você conferiu. O painel Validação apresenta a análise automática do contrato.</p>
    {(['fontes', 'jogo'] as const).map(campo => <label key={campo}>{campo === 'fontes' ? 'Fontes consultadas e comparações' : 'Conferência no jogo'}
      <textarea rows={3} value={texto(validacao[campo])} onChange={e => {
        const nova = alterarCampos(validacao, { [campo]: e.currentTarget.value || undefined });
        alterar(alterarGeral(projeto, 'ficha', { validacao: Object.keys(nova).length ? nova : undefined }));
      }} />
    </label>)}
    <h3>Notas privadas do projeto</h3>
    {(['instrucoes', 'midias', 'autorizacao'] as const).map(campo => <label key={campo}>
      {campo === 'instrucoes' ? 'Verificação das instruções' : campo === 'midias' ? 'Verificação das mídias' : 'Autorização de utilização e pendências'}
      <textarea rows={3} value={notas[campo] ?? ''} onChange={e => alterar({
        ...projeto, conferencia: { ...notas, [campo]: e.currentTarget.value || undefined },
      })} />
    </label>)}
  </section>;
}

export function Fontes({ caminho }: { caminho?: string }) {
  const [aba, abrir] = useState(caminho?.split('/')[2] ?? 'fontes');
  return <div className="campos-editor">
    <div className="acoes-lista">
      <button className="botao" aria-pressed={aba === 'fontes'} onClick={() => abrir('fontes')}>Fontes</button>
      <button className="botao" aria-pressed={aba === 'creditosDeMidia'} onClick={() => abrir('creditosDeMidia')}>Créditos de mídia</button>
      <button className="botao" aria-pressed={aba === 'validacao'} onClick={() => abrir('validacao')}>Conferência editorial</button>
    </div>
    {aba === 'fontes' ? <ListaDeFontes caminho={caminho} /> : aba === 'creditosDeMidia' ? <Creditos /> : <Conferencia />}
  </div>;
}
