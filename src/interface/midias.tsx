import { usarConfirmacao } from './dialogo.tsx';
import { useState } from 'react';
import { destino, formato, incluirUrl, prepararImagem, projetarMidias, removerMidia, tamanho, type Midia } from '../editorial/biblioteca.ts';
import { alterarGeral, fichaDe, objetoOuVazio, texto } from '../editorial/editores.ts';
import { objeto, type Json } from '../editorial/json.ts';
import { mover } from '../editorial/preparacao.ts';
import { chaveDaCaptura, diagnosticoDaGaleria, repeticoes } from '../editorial/referencias.ts';
import { normalizar } from '../editorial/roteiro.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { ehTexto } from '../validacao-do-guia-online.ts';
import { copiarImagem } from '../nativo/arquivos.ts';
import { CampoImagem, ImportarImagem, PreviaImagem, usarMidias } from './imagem.tsx';
import { BotoesDeOrdem } from './ordenacao.tsx';

function Galeria({ caminho }: { caminho?: string }) {
  const { projeto, alterar, indice: indiceMidias } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const ficha = fichaDe(projeto.rascunho);
  const capturas = Array.isArray(ficha.capturas) ? ficha.capturas : [];
  const publicadas = fichaDe(projetarMidias(projeto)).capturas;
  const problema = diagnosticoDaGaleria(Array.isArray(publicadas) ? publicadas : [], ficha.justificativaDasCapturas);
  const repetidas = repeticoes(capturas, chaveDaCaptura);
  const [posicao, selecionar] = useState(Number(caminho?.split('/')[3]) || 0);
  const indice = Math.max(0, Math.min(posicao, capturas.length - 1));
  const captura = objetoOuVazio(capturas[indice]);
  function guardar(lista: Json[]) {
    alterar(alterarGeral(projeto, 'ficha', { capturas: lista.length ? lista : undefined }));
  }
  function trocar(de: number, para: number) {
    guardar(mover(capturas, de, para));
    selecionar(para);
  }
  return <div className="colecoes">
    <section className="lista-editor" data-campo="capturas">
      <div className="cabecalho-lista">
        <h3>{capturas.length} {capturas.length === 1 ? 'captura' : 'capturas'}</h3>
        <button className="botao principal" onClick={() => {
          guardar([...capturas, { imagem: '', descricao: '' }]);
          selecionar(capturas.length);
        }}>Adicionar captura</button>
      </div>
      <small>Inclua sete cenas distintas. O mínimo é quatro, com justificativa para quatro a seis.</small>
      {problema && <small className="texto-erro" role="status">{problema.mensagem}</small>}
      <div className="registros">
        {capturas.map((item, i) => {
          const foto = objetoOuVazio(item);
          return <button key={i} className="registro" aria-current={i === indice} onClick={() => selecionar(i)}>
            <strong>{i + 1} · {texto(foto.descricao) || 'Descrição pendente'}</strong>
            <small>{indiceMidias.find(m => m.referencia === foto.imagem)?.nome || 'Imagem pendente'}</small>
            {repetidas.has(i) && <small className="texto-erro">Imagem repetida</small>}
          </button>;
        })}
      </div>
      <label data-campo="justificativaDasCapturas">Justificativa para a galeria reduzida
        <textarea rows={3} value={texto(ficha.justificativaDasCapturas)} onChange={e =>
          alterar(alterarGeral(projeto, 'ficha', { justificativaDasCapturas: e.currentTarget.value || undefined }))} />
      </label>
    </section>
    {capturas.length > 0 && <section className="propriedades campos-editor" key={indice}>
      <h3>Captura {indice + 1}</h3>
      {objeto(capturas[indice]) ? <>
        <CampoImagem rotulo="Imagem da captura" obrigatoria referencia={texto(captura.imagem)} mudar={(ref, p) =>
          alterarGeral(p, 'ficha', { capturas: capturas.map((item, i) => i === indice ? { ...captura, imagem: ref } : item) })} />
        <label>Descrição da cena<textarea rows={3} aria-invalid={!ehTexto(captura.descricao)} value={texto(captura.descricao)}
          onChange={e => guardar(capturas.map((item, i) => i === indice ? { ...captura, descricao: e.currentTarget.value } : item))} /></label>
      </> : <small className="texto-erro">Registro importado fora do formato oficial.</small>}
      <div className="acoes-lista">
        <BotoesDeOrdem total={capturas.length} indice={indice} mover={trocar} />
        <button className="botao" onClick={async () => {
          if (await pedirConfirmacao('Remover esta captura da galeria?')) {
            guardar(capturas.filter((_, i) => i !== indice));
            selecionar(Math.max(0, indice - 1));
          }
        }}>Remover captura</button>
      </div>
    </section>}
  </div>;
}

function PropriedadesDaMidia({ midia }: { midia: Midia }) {
  const { projeto, alterar, ir, executar, podeImportar } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const { local, referencia, usos, video } = midia;
  const alvo = local && destino(projeto, local);
  const [mensagem, avisar] = useState('');
  return <section className="propriedades campos-editor">
    <h3>{midia.nome || 'Referência ausente'}</h3>
    {video ? <small>YouTube · {referencia || 'ID pendente'}</small> : <>
      {!local && <small className="endereco-midia">{referencia}</small>}
      <PreviaImagem referencia={referencia} />
    </>}
    {local && <>
      <small>Arquivo no projeto · {formato(local.nome)?.toUpperCase()} · {(tamanho(local.dados) / 1024).toFixed(1)} KiB</small>
      {alvo ? <>
        <h3>Destino no GitHub Pages</h3>
        <code>{alvo.caminho}</code>
        <small>{alvo.url}</small>
        <small>{midia.colisao ? 'O destino já está registrado. Resolva o conflito antes de usar a imagem.' :
          alvo.pronto ? 'Destino preparado para revisão. Entregue a imagem autorizada ao mantenedor.' :
          'Pendente de preparação. O endereço ficará vazio nas cópias JSON.'}</small>
        <div className="acoes-lista">
          {!alvo.pronto ? <button className="botao" disabled={midia.colisao} onClick={() => {
            try { alterar(prepararImagem(projeto, local)); avisar(''); } catch (falha) { avisar(mensagemDeErro(falha)); }
          }}>Preparar destino</button> : <button className="botao" disabled={!podeImportar || midia.colisao} onClick={() => executar(async () => {
            if (await copiarImagem(alvo.caminho.split('/').pop()!, local.dados)) avisar('Cópia gravada para revisão.');
            return undefined;
          })}>Salvar cópia da imagem</button>}
        </div>
      </> : <small>Defina o ID do guia para preparar o destino.</small>}
    </>}
    {mensagem && <small role="status">{mensagem}</small>}
    <h3>{usos.length ? 'Utilizações' : 'Sem associação'}</h3>
    {usos.length > 0 && <div className="registros">{usos.map(({ caminho, tipo }) =>
      <div className="uso-midia" key={caminho}>
        <small>{tipo} · {caminho}</small>
        {!tipo.startsWith('Mapa') && tipo !== 'Campo adicional' && tipo !== 'Destino já referenciado' &&
          <button className="botao" onClick={() => ir(caminho)}>Editar</button>}
      </div>)}</div>}
    {usos.length > 0 && !video && <small>Resolva as associações antes de remover o registro. Vínculos de mapa e campos adicionais ficam protegidos.</small>}
    {!video && projeto.biblioteca?.some(m => m.referencia === referencia) &&
      <button className="botao" disabled={usos.length > 0} onClick={async () => {
        if (await pedirConfirmacao('Remover o registro da biblioteca? A origem e as versões anteriores serão preservadas.')) {
          alterar(removerMidia(projeto, referencia));
        }
      }}>Remover da biblioteca</button>}
  </section>;
}

function Biblioteca({ referencia }: { referencia?: Midia }) {
  const { indice, projeto, alterar } = usarMidias();
  const [busca, buscar] = useState('');
  const [tipo, filtrar] = useState('');
  const [estado, definir] = useState('');
  const [url, digitar] = useState('');
  const [erro, avisar] = useState('');
  const [selecao, selecionar] = useState<Pick<Midia, 'referencia' | 'video'> | undefined>(referencia);
  const visiveis = indice.filter(m =>
    (!tipo || (tipo === 'video' ? m.video : tipo === 'imagem' ? !m.video : m.usos.some(u => u.tipo === tipo))) &&
    (!estado || (estado === 'local' ? m.local : estado === 'remota' ? !m.video && !m.local :
      estado === 'importada' ? m.importada : estado === 'uso' ? m.usos.length : estado === 'livre' ? !m.usos.length : m.invalida)) &&
    normalizar([m.nome, m.referencia, ...m.usos.map(u => u.tipo + ' ' + u.caminho)].join(' ')).includes(normalizar(busca.trim())));
  const atual = visiveis.find(m => m.referencia === selecao?.referencia && m.video === selecao?.video) ?? visiveis[0];
  const tipos = new Set(indice.flatMap(m => m.usos.map(u => u.tipo)));
  function abrir(ref: string) {
    selecionar({ referencia: ref });
    buscar('');
    filtrar('');
    definir('');
    avisar('');
  }
  return <div className="colecoes">
    <section className="lista-editor">
      <div className="cabecalho-lista">
        <small>{visiveis.length} de {indice.length} referências</small>
        <ImportarImagem incluir={(ref, p) => { abrir(ref); return p; }} />
      </div>
      <div className="linha-acao">
        <input type="url" aria-label="Endereço da imagem" placeholder="https://" value={url} onChange={e => digitar(e.currentTarget.value)} />
        <button className="botao" disabled={!url} onClick={() => {
          try {
            alterar(incluirUrl(projeto, url));
            abrir(url);
            digitar('');
          } catch (falha) { avisar(mensagemDeErro(falha)); }
        }}>Adicionar URL</button>
      </div>
      {erro && <small role="alert" className="texto-erro">{erro}</small>}
      <small>PNG, JPEG, WebP ou AVIF · até 12 MiB por arquivo e 32 MiB no projeto. URLs do Pages, Steam ou Exophase.</small>
      <input type="search" aria-label="Pesquisar mídias" placeholder="Buscar nome, endereço ou uso" value={busca} onChange={e => buscar(e.currentTarget.value)} />
      <div className="grade-filtros">
        <select aria-label="Tipo de mídia" value={tipo} onChange={e => filtrar(e.currentTarget.value)}>
          <option value="">Todos os tipos</option><option value="imagem">Imagens</option><option value="video">Vídeos</option>
          {[...tipos].map(t => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Origem ou estado" value={estado} onChange={e => definir(e.currentTarget.value)}>
          <option value="">Todas as origens</option><option value="local">Locais</option><option value="remota">URLs</option>
          <option value="importada">Importadas</option><option value="uso">Em uso</option><option value="livre">Sem associação</option>
          <option value="erro">Ausentes ou inválidas</option>
        </select>
      </div>
      <div className="registros">
        {visiveis.map(m => <button key={(m.video ? 'v' : 'i') + m.referencia} className="registro" aria-current={m === atual} onClick={() => selecionar(m)}>
          <strong>{m.nome || 'Referência ausente'}</strong>
          <small>{m.video ? 'YouTube' : m.local ? 'Local · ' + m.referencia.slice(-8) : 'URL'}{m.importada && ' · Importada'} · {m.usos.length ? m.usos.length + ' usos' : 'Sem associação'}</small>
          {m.invalida && <small className="texto-erro">Referência ausente ou inválida</small>}
          {m.local && !destino(projeto, m.local)?.pronto && <small className="detalhes-registro">Destino pendente</small>}
        </button>)}
      </div>
      {!visiveis.length && <p className="dica">{indice.length ? 'Ajuste os filtros para ver outras referências.' : 'Importe uma imagem ou adicione uma URL.'}</p>}
    </section>
    {atual && <PropriedadesDaMidia key={(atual.video ? 'v' : 'i') + atual.referencia} midia={atual} />}
  </div>;
}

export function Midias({ caminho, referencia }: { caminho?: string; referencia?: Midia }) {
  const [galeria, abrir] = useState(!!caminho);
  return <div className="campos-editor">
    <div className="acoes-lista">
      <button className="botao" aria-pressed={!galeria} onClick={() => abrir(false)}>Biblioteca</button>
      <button className="botao" aria-pressed={galeria} onClick={() => abrir(true)}>Galeria</button>
    </div>
    {galeria ? <Galeria caminho={caminho} /> : <Biblioteca referencia={referencia} />}
  </div>;
}
