import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ehTexto } from '../validacao-do-guia-online.ts';
import { mover } from '../editorial/preparacao.ts';
import type { Json } from '../editorial/json.ts';
import { texto } from '../editorial/editores.ts';

type Ordem = { total: number; indice: number; mover: (de: number, para: number) => void };

export function BotoesDeOrdem({ total, indice, mover }: Ordem) {
  return <>
    <button className="botao" disabled={indice <= 0} onClick={() => mover(indice, indice - 1)}>Subir</button>
    <button className="botao" disabled={indice < 0 || indice >= total - 1} onClick={() => mover(indice, indice + 1)}>Descer</button>
  </>;
}

export function Ordenacao({ total, mover, children }: Omit<Ordem, 'indice'> & {
  children: (linha: (indice: number, conteudo: ReactNode, chave?: number) => ReactNode) => ReactNode;
}) {
  const painel = useRef<HTMLDivElement>(null);
  const origem = useRef<number>(undefined);
  const [destino, marcar] = useState<number>();
  function cancelar() {
    origem.current = undefined;
    marcar(undefined);
  }
  function alvo(e: PointerEvent<HTMLDivElement>) {
    const linha = document.elementFromPoint(e.clientX, e.clientY)?.closest('.linha-ordenavel');
    if (linha?.parentElement === e.currentTarget) return Number(linha.getAttribute('data-indice'));
  }
  return <div ref={painel} className="ordenacao" tabIndex={-1}
    onKeyDown={e => { if (e.key === 'Escape') cancelar(); }}
    onPointerCancel={cancelar} onLostPointerCapture={cancelar}
    onPointerMove={e => {
      if (origem.current === undefined) return;
      const area = e.currentTarget.parentElement;
      if (area?.classList.contains('registros')) {
        const limites = area.getBoundingClientRect();
        if (e.clientY < limites.top + 25) area.scrollTop -= 12;
        if (e.clientY > limites.bottom - 25) area.scrollTop += 12;
      }
      marcar(alvo(e));
    }}
    onPointerUp={e => {
      const de = origem.current;
      const para = alvo(e);
      cancelar();
      if (de !== undefined && para !== undefined && de !== para) mover(de, para);
    }}>
    {children((i, conteudo, chave = i) => <div key={chave} className="linha-ordenavel"
      data-destino={destino === i ? i < (origem.current ?? 0) ? 'antes' : 'depois' : undefined}
      data-indice={i}>
      {total > 1 && <span className="alca" title="Arraste para reorganizar. Esc cancela."
        onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.preventDefault();
          painel.current?.focus({ preventScroll: true });
          painel.current?.setPointerCapture(e.pointerId);
          origem.current = i;
        }} aria-hidden="true">⠿</span>}
      {conteudo}
    </div>)}
  </div>;
}

export function TextosOrdenados({ valor, rotulo, mudar }: {
  valor: Json | undefined;
  rotulo: string;
  mudar: (valores: Json[]) => void;
}) {
  const lista = Array.isArray(valor) ? valor : [];
  const ordem = { total: lista.length, mover: (de: number, para: number) => mudar(mover(lista, de, para)) };
  return <div className="textos-ordenados">
    <Ordenacao {...ordem}>{linha => lista.map((v, i) => linha(i, <div className="texto-ordenavel">
      <label>{rotulo} {i + 1}
        <textarea rows={3} value={texto(v)} aria-invalid={!ehTexto(v)} onChange={e => {
          const nova = lista.slice();
          nova[i] = e.currentTarget.value;
          mudar(nova);
        }} />
      </label>
      <div className="acoes-lista">
        <BotoesDeOrdem {...ordem} indice={i} />
        <button className="botao" onClick={() => mudar(lista.filter((_, n) => n !== i))}>Remover</button>
      </div>
    </div>))}</Ordenacao>
    <button className="botao" onClick={() => mudar([...lista, ''])}>Adicionar {rotulo.toLowerCase()}</button>
  </div>;
}
