import { useState } from 'react';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { ehTexto, ehVideoDoGuia } from '../validacao-do-guia-online.ts';
import { alterarCampos, objetoOuVazio, texto, type Campos } from '../editorial/editores.ts';
import type { ObjetoJson } from '../editorial/json.ts';

function Previa({ url, descricao }: { url: string; descricao: string }) {
  const [estado, mostrar] = useState<'fechada' | 'aberta' | 'erro'>('fechada');
  if (estado === 'erro') return <p className="texto-erro">Imagem indisponível.</p>;
  return estado === 'aberta' ? <div className="previa">
    <img referrerPolicy="no-referrer" src={url} alt={descricao} onError={() => mostrar('erro')} />
    <button className="botao" onClick={() => mostrar('fechada')}>Ocultar</button>
  </div> : <button className="botao" onClick={() => mostrar('aberta')}>Carregar prévia pela internet</button>;
}

export function MidiaEtapa({ passo, mudar }: { passo: ObjetoJson; mudar: (campos: Campos) => void }) {
  const foto = objetoOuVazio(passo.foto);
  const video = objetoOuVazio(passo.video);
  const url = texto(foto.imagem);
  const valido = ehVideoDoGuia(video) && (video.resumo === undefined || ehTexto(video.resumo));
  const alterarFoto = (campos: Campos) => mudar({ foto: alterarCampos(foto, campos) });
  const alterarVideo = (campos: Campos) => mudar({ video: alterarCampos(video, campos) });
  return <>
    <details data-campo="foto">
      <summary>Foto {passo.foto !== undefined && (ehMidiaDeGuiaOficial(url) && ehTexto(foto.descricao) ? '· Cadastrada' : '· Revisar')}</summary>
      <div className="bloco-campos">
        {passo.foto === undefined ? <button className="botao" onClick={() => alterarFoto({ imagem: '', descricao: '' })}>Adicionar foto</button> : <>
          <label>Endereço da foto<input value={url} aria-invalid={!ehMidiaDeGuiaOficial(url)} onChange={e => alterarFoto({ imagem: e.currentTarget.value })} /></label>
          <label>Descrição da foto<input value={texto(foto.descricao)} aria-invalid={!ehTexto(foto.descricao)} onChange={e => alterarFoto({ descricao: e.currentTarget.value })} /></label>
          {ehMidiaDeGuiaOficial(url) ? <Previa key={url} url={url} descricao={texto(foto.descricao)} /> :
            <small className="texto-erro">Use um endereço oficial de imagem em HTTPS.</small>}
          <button className="botao" onClick={() => mudar({ foto: undefined })}>Remover foto</button>
        </>}
      </div>
    </details>
    <details data-campo="video">
      <summary>Vídeo do YouTube {passo.video !== undefined && (valido ? '· Cadastrado' : '· Revisar')}</summary>
      <div className="bloco-campos">
        {passo.video === undefined ? <button className="botao" onClick={() => alterarVideo({ video: '', inicio: 0, titulo: '', canal: '' })}>Adicionar vídeo</button> : <>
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
          <button className="botao" onClick={() => mudar({ video: undefined })}>Remover vídeo</button>
        </>}
      </div>
    </details>
  </>;
}
