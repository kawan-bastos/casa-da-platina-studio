import { createContext, useContext, useEffect, useState } from 'react';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { arquivoDaImagem, incluirImagem, incluirUrl, type ImagemLocal, type Midia } from '../editorial/biblioteca.ts';
import type { ObjetoJson } from '../editorial/json.ts';
import type { Tamanho } from '../editorial/cartografia.ts';
import type { ProjetoDeGuia } from '../editorial/projeto.ts';
import { mensagemDeErro } from '../editorial/sessao.ts';
import { limiteDePixels } from '../editorial/dimensoes-imagem.ts';
import { selecionarImagem } from '../nativo/arquivos.ts';
import type { EditorProps } from './edicao.tsx';

export const ContextoMidias = createContext<(EditorProps & { indice: Midia[]; ir: (caminho: string) => void; simular: (regiao: ObjetoJson, ponto: ObjetoJson) => void }) | null>(null);
export const usarMidias = () => useContext(ContextoMidias)!;

export async function medirImagem(local: ImagemLocal) {
  const bitmap = await createImageBitmap(arquivoDaImagem(local)).catch(() => {
    throw new Error('Não foi possível decodificar a imagem. Confira o arquivo e o formato.');
  });
  const tamanho = { largura: bitmap.width, altura: bitmap.height };
  bitmap.close();
  if (!tamanho.largura || !tamanho.altura || tamanho.largura * tamanho.altura > limiteDePixels) {
    throw new Error('Use uma imagem de até 40 megapixels.');
  }
  return tamanho;
}

export function ImportarImagem({ incluir }: {
  incluir: (ref: string, p: ProjetoDeGuia, tamanho: Tamanho) => ProjetoDeGuia | Promise<ProjetoDeGuia>;
}) {
  const { projeto, executar, podeImportar } = usarMidias();
  return <button className="botao" disabled={!podeImportar} onClick={() => executar(async () => {
    const arquivo = await selecionarImagem();
    if (!arquivo) return;
    const novo = incluirImagem(projeto, arquivo);
    return incluir(novo.local.referencia, novo.projeto, await medirImagem(novo.local));
  })}>Importar imagem</button>;
}

function Miniatura({ local, classe }: { local: ImagemLocal; classe: string }) {
  const [url, mostrar] = useState('');
  const [erro, falhou] = useState(false);
  useEffect(() => {
    const endereco = URL.createObjectURL(arquivoDaImagem(local));
    mostrar(endereco);
    return () => URL.revokeObjectURL(endereco);
  }, [local]);
  return erro ? <small className="texto-erro">Imagem local indisponível ou corrompida.</small> :
    url && <img className={classe} loading="lazy" src={url} alt={local.nome} onError={() => falhou(true)} />;
}

export function PreviaImagem({ referencia, classe = '' }: { referencia: string; classe?: string }) {
  const { indice } = usarMidias();
  const local = indice.find(m => m.referencia === referencia)?.local;
  const [estado, mostrar] = useState<'oculta' | 'aberta' | 'erro'>('oculta');
  if (!referencia) return null;
  if (local) return <div className="previa"><Miniatura key={referencia} local={local} classe={classe} /></div>;
  if (referencia.startsWith('studio:')) return <small className="texto-erro">Imagem ausente do projeto.</small>;
  if (!ehMidiaDeGuiaOficial(referencia)) return <small className="texto-erro">Endereço de imagem inválido ou origem não permitida.</small>;
  return <div className="previa">
    <button className="botao" onClick={() => mostrar(estado === 'aberta' ? 'oculta' : 'aberta')}>
      {estado === 'aberta' ? 'Ocultar' : estado === 'erro' ? 'Tentar novamente' : 'Carregar prévia pela internet'}
    </button>
    {estado === 'erro' && <small className="texto-erro">Imagem indisponível.</small>}
    {estado === 'aberta' && <img className={classe} referrerPolicy="no-referrer" src={referencia} alt="Prévia" onError={() => mostrar('erro')} />}
  </div>;
}

export function CampoImagem({ rotulo, referencia, mudar, classe, obrigatoria }: {
  rotulo: string;
  referencia: string;
  mudar: (ref: string, projeto: ProjetoDeGuia) => ProjetoDeGuia;
  classe?: string;
  obrigatoria?: boolean;
}) {
  const { indice, alterar, projeto } = usarMidias();
  const [url, digitar] = useState('');
  const [erro, avisar] = useState('');
  const atual = indice.find(m => m.referencia === referencia && !m.video);
  const imagens = indice.filter(m => !m.video && !m.invalida);
  function aplicar(ref: string, base = projeto) {
    try {
      alterar(mudar(ref, base));
      digitar('');
      avisar('');
    } catch (falha) { avisar(mensagemDeErro(falha)); }
  }
  return <div className="campo-imagem">
    <label>{rotulo}
      <select value={atual && !atual.invalida ? referencia : ''} onChange={e => aplicar(e.currentTarget.value)}>
        <option value="">{obrigatoria ? 'Selecione uma imagem' : 'Sem imagem'}</option>
        {imagens.map(m => <option key={m.referencia} value={m.referencia}>
          {m.nome} · {m.local ? 'Local · ' + m.referencia.slice(-8) : m.referencia}
        </option>)}
      </select>
    </label>
    {referencia && !atual?.local && <small className="endereco-midia">{referencia}</small>}
    <div className="acoes-lista">
      <ImportarImagem incluir={mudar} />
      {referencia && <button className="botao" onClick={() => aplicar('')}>Remover associação</button>}
    </div>
    <div className="linha-acao">
      <input type="url" aria-label={'URL · ' + rotulo} placeholder="https://" value={url} onChange={e => digitar(e.currentTarget.value)} />
      <button className="botao" disabled={!url} onClick={() => {
        try { aplicar(url, incluirUrl(projeto, url)); } catch (falha) { avisar(mensagemDeErro(falha)); }
      }}>Usar URL</button>
    </div>
    {erro && <small className="texto-erro" role="alert">{erro}</small>}
    {obrigatoria && !referencia && <small className="texto-erro">Imagem pendente.</small>}
    <PreviaImagem key={referencia} referencia={referencia} classe={classe} />
  </div>;
}
