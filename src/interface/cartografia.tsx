import { memo, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { ehMidiaDeGuiaOficial } from '../midias-dos-guias-oficiais.ts';
import { arquivoDaImagem, type ImagemLocal } from '../editorial/biblioteca.ts';
import { limiteDePixels } from '../editorial/dimensoes-imagem.ts';
import { aproximar, dentro, enquadrar, posicionar, type Camera, type Posicao, type Tamanho } from '../editorial/cartografia.ts';
import { idMapa, tituloMapa } from '../editorial/mapas.ts';
import { chave } from '../editorial/roteiro.ts';
import type { ObjetoJson } from '../editorial/json.ts';

type Props = {
  imagem: string;
  local?: ImagemLocal;
  tamanho?: Tamanho;
  pontos: ObjetoJson[];
  selecionado?: ObjetoJson;
  concluidos?: ReadonlySet<string>;
  provisoria?: Posicao;
  selecionar: (ponto: ObjetoJson) => void;
  posicionando?: (posicao: Posicao) => void;
  medir?: (tamanho: Tamanho) => void;
  conferirImagem?: (igual: boolean) => void;
};

const Pontos = memo(function Pontos({ pontos, tamanho, selecionado, concluidos, selecionar }: Pick<Props, 'pontos' | 'tamanho' | 'selecionado' | 'concluidos' | 'selecionar'>) {
  if (!tamanho) return null;
  return pontos.map(pt => {
    if (!dentro(tamanho, pt.x, pt.y)) return null;
    const { x, y } = pt as ObjetoJson & Posicao;
    return <button type="button" key={chave(pt)} title={tituloMapa(pt)} aria-label={tituloMapa(pt)}
      aria-pressed={selecionado === pt} className={concluidos?.has(idMapa(pt)) ? 'concluido' : ''}
      style={{ left: x / tamanho.largura * 100 + '%', top: y / tamanho.altura * 100 + '%' }}
      onClick={() => selecionar(pt)} />;
  });
});

export function Cartografia(props: Props) {
  const { imagem, local, tamanho, selecionado, posicionando, provisoria, medir } = props;
  const painel = useRef<HTMLDivElement>(null);
  const gesto = useRef<{ id: number; inicio: Posicao; camera: Camera; arrastou: boolean } | undefined>(undefined);
  const [area, redimensionar] = useState<Tamanho>();
  const [camera, mover] = useState<Camera>();
  const [url, carregar] = useState('');
  const [erro, falhar] = useState('');
  const [real, detectar] = useState<Tamanho>();
  const igual = tamanho && real && tamanho.largura === real.largura && tamanho.altura === real.altura;
  const base = real ?? tamanho;
  const largura = base?.largura;
  const altura = base?.altura;
  const inicial = area && area.largura && area.altura && base ? enquadrar(area, base) : undefined;
  const vista = camera ?? inicial;
  const foco = provisoria ?? (selecionado && base && dentro(base, selecionado.x, selecionado.y)
    ? { x: selecionado.x as number, y: selecionado.y as number } : undefined);
  const emPosicionamento = Boolean(posicionando);
  useEffect(() => {
    props.conferirImagem?.(!!igual && !erro);
  }, [igual, erro, props.conferirImagem]);

  useLayoutEffect(() => {
    // O botão que iniciou a operação pode desaparecer ou ficar desabilitado.
    if (emPosicionamento) painel.current?.focus();
  }, [emPosicionamento]);

  useEffect(() => {
    if (!local) return;
    try {
      const temporaria = URL.createObjectURL(arquivoDaImagem(local));
      carregar(temporaria);
      return () => URL.revokeObjectURL(temporaria);
    } catch { falhar('Imagem local indisponível.'); }
  }, [local]);
  useLayoutEffect(() => {
    const elemento = painel.current!;
    const observador = new ResizeObserver(([{ contentRect }]) => {
      redimensionar({ largura: contentRect.width, altura: contentRect.height });
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);
  useLayoutEffect(() => {
    mover(undefined);
    gesto.current = undefined;
  }, [area, largura, altura]);
  useLayoutEffect(() => {
    if (inicial && area && base && foco) mover(enquadrar(area, base, 2, foco));
  }, [selecionado, provisoria?.x, provisoria?.y, area, largura, altura]);

  function zoom(fator: number, ancora?: Posicao) {
    if (!vista || !area || !inicial) return;
    const escala = Math.min(inicial.escala * 32, Math.max(inicial.escala / 2, vista.escala * fator));
    mover(aproximar(vista, ancora ?? { x: area.largura / 2, y: area.altura / 2 }, escala));
  }

  useEffect(() => {
    const elemento = painel.current!;
    function roda(e: WheelEvent) {
      if (!vista || !real) return;
      e.preventDefault();
      const rect = elemento.getBoundingClientRect();
      zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, { x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    elemento.addEventListener('wheel', roda, { passive: false });
    return () => elemento.removeEventListener('wheel', roda);
  }, [vista, real, area, largura, altura]);

  function ponteiro(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function arrastar(e: PointerEvent<HTMLDivElement>) {
    const atual = gesto.current;
    if (!atual || e.pointerId !== atual.id) return;
    const pos = ponteiro(e);
    const dx = pos.x - atual.inicio.x;
    const dy = pos.y - atual.inicio.y;
    if (!atual.arrastou && Math.hypot(dx, dy) < 4) return;
    atual.arrastou = true;
    mover({ ...atual.camera, x: atual.camera.x + dx, y: atual.camera.y + dy });
  }

  const permitida = ehMidiaDeGuiaOficial(imagem);
  return <div className="cartografia">
    <div className="ferramentas-mapa">
      <button disabled={!vista} onClick={() => zoom(1 / 1.25)} aria-label="Afastar">−</button>
      <small>{vista && inicial?.escala ? Math.round(100 * vista.escala / inicial.escala) + '%' : '—'}</small>
      <button disabled={!vista} onClick={() => zoom(1.25)} aria-label="Aproximar">+</button>
      <button disabled={!vista} onClick={() => mover(undefined)}>Ajustar</button>
      <button disabled={!area || !base || !vista} onClick={() => {
        if (area && base && vista && inicial) mover(enquadrar(area, base, vista.escala / inicial.escala));
      }}>Centralizar</button>
      <button disabled={!foco || !area || !base} onClick={() => {
        if (area && base && foco) mover(enquadrar(area, base, 2, foco));
      }}>Localizar</button>
    </div>
    <div className={'janela-mapa' + (posicionando ? ' posicionando' : '')} ref={painel} tabIndex={0}
      aria-label={posicionando ? 'Mapa. Use as setas para mover e Enter para posicionar no centro.' :
        'Mapa. Use as setas para mover, mais e menos para zoom.'}
      onKeyDown={e => {
        if (!vista || e.target !== e.currentTarget) return;
        const deslocamentos: Record<string, Posicao> = {
          ArrowUp: { x: 0, y: 40 }, ArrowDown: { x: 0, y: -40 },
          ArrowLeft: { x: 40, y: 0 }, ArrowRight: { x: -40, y: 0 },
        };
        const delta = deslocamentos[e.key];
        if (delta) {
          e.preventDefault();
          mover({ ...vista, x: vista.x + delta.x, y: vista.y + delta.y });
        } else if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.25 : 1 / 1.25);
        else if (e.key === 'Home') mover(undefined);
        else if (e.key === 'Enter' && posicionando && igual && tamanho && area) {
          const posicao = posicionar(vista, tamanho, { x: area.largura / 2, y: area.altura / 2 });
          if (posicao) posicionando(posicao);
        }
      }}
      onPointerDown={e => {
        if (!vista || !real || !e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
        gesto.current = { id: e.pointerId, inicio: ponteiro(e), camera: vista, arrastou: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={arrastar}
      onPointerUp={e => {
        const atual = gesto.current;
        if (!atual || atual.id !== e.pointerId) return;
        arrastar(e);
        gesto.current = undefined;
        if (!atual.arrastou && posicionando && tamanho && igual) {
          const posicao = posicionar(atual.camera, tamanho, ponteiro(e));
          if (posicao) posicionando(posicao);
        }
      }}
      onPointerCancel={() => { gesto.current = undefined; }}
      onLostPointerCapture={() => { gesto.current = undefined; }}>
      {url && !erro && <div className="plano-mapa" style={vista && base ? {
        width: base.largura * vista.escala, height: base.altura * vista.escala,
        transform: 'translate(' + vista.x + 'px,' + vista.y + 'px)',
      } : undefined}>
        <img draggable={false} src={url} alt="Imagem cartográfica" referrerPolicy="no-referrer"
          onError={() => falhar('Imagem indisponível. Confira o arquivo ou a conexão.')}
          onLoad={e => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (!naturalWidth || !naturalHeight || naturalWidth * naturalHeight > limiteDePixels) {
              falhar('Use uma imagem de até 40 megapixels.');
              return;
            }
            detectar({ largura: naturalWidth, altura: naturalHeight });
          }} />
        {igual && <Pontos pontos={props.pontos} tamanho={tamanho} selecionado={selecionado} concluidos={props.concluidos} selecionar={props.selecionar} />}
        {igual && provisoria && tamanho && <span className="posicao-provisoria"
          style={{ left: provisoria.x / tamanho.largura * 100 + '%', top: provisoria.y / tamanho.altura * 100 + '%' }} />}
      </div>}
      {posicionando && igual && <span className="mira-mapa" aria-hidden="true" />}
      {(!url || erro) && <div className="aviso-mapa">
        {erro || (!imagem ? 'Selecione a imagem da região.' : local ? 'Abrindo imagem…' :
          permitida ? <button onClick={() => carregar(imagem)}>Carregar pela internet</button> :
          'Imagem ausente ou endereço inválido.')}
      </div>}
    </div>
    {real && !igual && <div className="aviso-dimensoes" role="alert">
      Imagem de {real.largura} × {real.altura} px. Confira as dimensões da região antes de posicionar.
      {medir && <button onClick={() => medir(real)}>Usar dimensões da imagem</button>}
    </div>}
  </div>;
}
