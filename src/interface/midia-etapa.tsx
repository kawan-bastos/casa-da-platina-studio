import { usarConfirmacao } from './dialogo.tsx';
import { useState } from 'react';
import { CampoImagem, usarMidias } from './imagem.tsx';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { lerYoutube } from '../editorial/referencias.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { ehTexto, ehVideoDoGuia } from '../validacao-do-guia-online.ts';
import { alterarCampos, objetoOuVazio, texto, type Campos } from '../editorial/editores.ts';
import type { ObjetoJson } from '../editorial/json.ts';

export function MidiaEtapa({ passo, mudar, associar }: {
  passo: ObjetoJson;
  mudar: (campos: Campos) => void;
  associar: (p: ProjetoDeGuia, foto: ObjetoJson) => ProjetoDeGuia;
}) {
  const { indice } = usarMidias();
  const pedirConfirmacao = usarConfirmacao();
  const [link, digitar] = useState('');
  const [erro, avisar] = useState('');
  const foto = objetoOuVazio(passo.foto);
  const video = objetoOuVazio(passo.video);
  const url = texto(foto.imagem);
  const valido = ehVideoDoGuia(video) && (video.resumo === undefined || ehTexto(video.resumo));
  const alterarFoto = (campos: Campos) => mudar({ foto: alterarCampos(foto, campos) });
  const alterarVideo = (campos: Campos) => mudar({ video: alterarCampos(video, campos) });
  return <>
    <details data-campo="foto">
      <summary>Foto {passo.foto !== undefined && (indice.some(m => m.referencia === url && !m.video && !m.invalida) && ehTexto(foto.descricao) ? '· Cadastrada' : '· Revisar')}</summary>
      <div className="bloco-campos">
        {passo.foto === undefined ? <button className="botao" onClick={() => alterarFoto({ imagem: '', descricao: '' })}>Adicionar foto</button> : <>
          <CampoImagem rotulo="Imagem da etapa" referencia={url} obrigatoria
            mudar={(ref, p) => associar(p, { ...foto, imagem: ref })} />
          <label>Descrição da foto<input value={texto(foto.descricao)} aria-invalid={!ehTexto(foto.descricao)} onChange={e => alterarFoto({ descricao: e.currentTarget.value })} /></label>
          <button className="botao" onClick={async () => {
            if (await pedirConfirmacao('Remover a foto e sua descrição desta etapa?')) mudar({ foto: undefined });
          }}>Remover foto</button>
        </>}
      </div>
    </details>
    <details data-campo="video">
      <summary>Vídeo do YouTube {passo.video !== undefined && (valido ? '· Cadastrado' : '· Revisar')}</summary>
      <div className="bloco-campos">
        {passo.video === undefined ? <button className="botao" onClick={() => alterarVideo({ video: '', inicio: 0, titulo: '', canal: '' })}>Adicionar vídeo</button> : <>
          <div className="linha-acao">
            <input type="url" aria-label="URL do YouTube" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={e => digitar(e.currentTarget.value)} />
            <button className="botao" disabled={!link} onClick={async () => {
              try {
                const dados = lerYoutube(link);
                if (video.video && !await pedirConfirmacao('Substituir o ID e os tempos do vídeo? Confira o título e o canal.')) return;
                alterarVideo(dados);
                digitar('');
                avisar('');
              } catch (falha) { avisar(mensagemDeErro(falha)); }
            }}>Usar URL</button>
          </div>
          {erro && <small className="texto-erro" role="alert">{erro}</small>}
          <label>ID do vídeo<input value={texto(video.video)} onChange={e => alterarVideo({ video: e.currentTarget.value })} /></label>
          <div className="linha-campos">
            <label>Título do vídeo<input value={texto(video.titulo)} onChange={e => alterarVideo({ titulo: e.currentTarget.value })} /></label>
            <label>Canal<input value={texto(video.canal)} onChange={e => alterarVideo({ canal: e.currentTarget.value })} /></label>
          </div>
          <div className="linha-campos">
            {(['inicio', 'fim'] as const).map(campo => <label key={campo}>{campo === 'inicio' ? 'Início' : 'Fim opcional'} em segundos
              <input type="number" min="0" step="1" value={typeof video[campo] === 'number' ? String(video[campo]) : ''}
                onChange={e => alterarVideo({ [campo]: e.currentTarget.value ? e.currentTarget.valueAsNumber : undefined })} />
            </label>)}
          </div>
          <label>Resumo opcional<textarea rows={2} value={texto(video.resumo)} onChange={e => alterarVideo({ resumo: e.currentTarget.value || undefined })} /></label>
          {!valido && <small className="texto-erro">Informe ID de 11 caracteres, título, canal e início em segundos inteiros. O fim deve ser posterior ao início.</small>}
          <button className="botao" onClick={async () => {
            if (await pedirConfirmacao('Remover a referência de vídeo desta etapa?')) {
              digitar('');
              avisar('');
              mudar({ video: undefined });
            }
          }}>Remover vídeo</button>
        </>}
      </div>
    </details>
  </>;
}
