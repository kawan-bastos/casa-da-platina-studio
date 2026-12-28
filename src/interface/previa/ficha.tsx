import { useEffect, useMemo, useRef, useState } from 'react';
import type { Midia } from '../../editorial/biblioteca.ts';
import { ids, texto } from '../../editorial/editores.ts';
import { contexto, id, iniciar, projetarPrevia, reconciliar, titulo, type Aba, type Parte, type Simulacao } from '../../editorial/previa.ts';
import type { ProjetoDeGuia } from '../../editorial/projeto.ts';
import { chave } from '../../editorial/roteiro.ts';
import type { Diagnostico, DiagnosticoDoProjeto } from '../../editorial/validacao.ts';
import { AmbienteDaPrevia, Diagnosticos, Imagem, Limite, Pendencia, usarPrevia } from './comum.tsx';
import { Fontes, Geral, Preparacao } from './geral.tsx';
import { Conquistas, Progresso } from './conquistas.tsx';
import { Checklist, Roteiro } from './roteiro.tsx';
import { Mapa } from './mapa.tsx';
import './previa.css';

type Props = {
  aberta: boolean;
  alvoMapa?: { regiao: number; ponto: number };
  fechar: () => void;
  projeto: ProjetoDeGuia;
  indice: Midia[];
  diagnostico: DiagnosticoDoProjeto;
  corrigir: (caminho?: string, d?: Diagnostico) => void;
};

const abas: Record<Aba, string> = {
  geral: 'Visão geral', conquistas: 'Conquistas', guia: 'Guia de Platina', mapa: 'Mapa interativo',
};

function Guia() {
  const { ctx, s, mudar, visita } = usarPrevia();
  const secoes: { parte: Parte; nome: string; expansao?: string }[] = [
    { parte: 'preparacao', nome: 'Antes de começar' },
    { parte: 'roteiro', nome: 'Roteiro' },
    { parte: 'objetivos', nome: 'Jogo base' },
    ...ctx.expansoes.map(e => ({ parte: 'objetivos' as const, nome: titulo(e), expansao: id(e) })),
  ];
  if (ctx.listas.length) secoes.push({ parte: 'checklist', nome: 'Checklist' });
  secoes.push({ parte: 'fontes', nome: 'Fontes e validação' });
  const atual = secoes.find(v => v.parte === s.parte && (v.expansao ?? '') === s.expansao) ?? secoes[0];
  return <>
    <Progresso />
    <div className="corpo-guia">
      <nav aria-label="Neste guia">
        <h3>Neste guia</h3>
        {secoes.map(v => <button key={v.parte + '/' + (v.expansao ?? '')} aria-current={atual === v ? 'page' : undefined}
          onClick={() => mudar({ parte: v.parte, expansao: v.expansao ?? '', meta: undefined, item: undefined })}>
          {v.nome}
        </button>)}
      </nav>
      <article>
        <h2 tabIndex={-1} data-destino="secao">{atual.nome}</h2>
        <Limite key={atual.parte + '/' + (atual.expansao ?? '') + '/' + visita}>
          {atual.parte === 'preparacao' ? <Preparacao /> : atual.parte === 'roteiro' ? <Roteiro /> :
            atual.parte === 'objetivos' ? <Conquistas objetivos /> : atual.parte === 'checklist' ? <Checklist /> : <Fontes />}
        </Limite>
      </article>
    </div>
  </>;
}

function Ficha() {
  const { p, s, mudar, visita } = usarPrevia();
  const plataformas = ids(p.catalogo.plataformas).join(' · ');
  return <div className="ficha-previa">
    <header className={s.aba === 'geral' ? 'destaque-guia' : 'destaque-guia compacto'}>
      <Imagem key={p.arte} referencia={p.arte} descricao="Arte panorâmica" classe="arte-guia" />
      <Imagem key={'capa' + p.capa} referencia={p.capa} descricao="Capa" classe="capa-guia" />
      <div>
        <h1>{texto(p.catalogo.titulo) || 'Nome do jogo pendente'}</h1>
        <p>{plataformas || 'Plataformas pendentes'}</p>
        {s.aba === 'geral' && <p>{texto(p.resumo.resumo) || 'Resumo pendente'}</p>}
      </div>
    </header>
    <nav className="abas-guia" aria-label="Ficha do jogo">
      {(Object.keys(abas) as Aba[]).filter(a => a !== 'mapa' || p.temMapa).map(a =>
        <button key={a} aria-current={s.aba === a ? 'page' : undefined} onClick={() => mudar({ aba: a, meta: undefined })}>
          {abas[a]}
        </button>)}
    </nav>
    <Limite key={s.aba}>
      {s.aba === 'geral' ? <Geral /> : s.aba === 'conquistas' ? <Conquistas /> : s.aba === 'guia' ? <Guia /> : <Mapa key={visita} />}
    </Limite>
  </div>;
}

type Estado = { edicao: string; porEdicao: Map<string, Simulacao> };

export function PreviaDoGuia({ aberta, fechar, projeto, indice, diagnostico, corrigir, alvoMapa }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, guardar] = useState<Estado>({ edicao: '', porEdicao: new Map() });
  const [reinicios, reiniciar] = useState(0);
  const [visita, visitar] = useState(0);
  const [foco, focar] = useState<{ alvo: number | 'secao' }>();
  const dados = projeto.rascunho;
  const p = useMemo(() => aberta ? projetarPrevia(dados) : undefined, [aberta, dados]);
  const locais = useMemo(() => new Map(indice.flatMap(m => m.local ? [[m.referencia, m.local] as const] : [])), [indice]);
  const selecionada = p?.validas.find(e => id(e) === estado.edicao) ?? p?.validas[0];
  const edicao = selecionada ? id(selecionada) : '';
  const ctx = useMemo(() => p && contexto(p, selecionada), [p, selecionada]);
  useEffect(() => {
    if (!p) return;
    guardar(anterior => {
      const porEdicao = new Map<string, Simulacao>();
      for (const [codigo, s] of anterior.porEdicao) {
        const registro = p.validas.find(e => id(e) === codigo);
        if (registro || !codigo && !p.validas.length) {
          porEdicao.set(codigo, reconciliar(p, contexto(p, registro), s));
        }
      }
      return { edicao: anterior.edicao, porEdicao };
    });
  }, [p]);
  useEffect(() => {
    const elemento = dialogo.current;
    if (!aberta || !elemento) return;
    elemento.showModal();
    return () => elemento.close();
  }, [aberta]);
  useEffect(() => {
    if (!foco || !aberta) return;
    const alvo = dialogo.current?.querySelector<HTMLElement>('[data-destino="' + foco.alvo + '"]');
    alvo?.focus({ preventScroll: true });
    alvo?.scrollIntoView({ block: 'start' });
    focar(undefined);
  }, [foco, aberta]);
  useEffect(() => {
    if (!aberta || !alvoMapa) return;
    guardar(anterior => {
      const porEdicao = new Map(anterior.porEdicao);
      porEdicao.set(edicao, { ...(porEdicao.get(edicao) ?? iniciar()), aba: 'mapa', ...alvoMapa });
      return { edicao, porEdicao };
    });
    visitar(n => n + 1);
    focar({ alvo: alvoMapa.ponto });
  }, [aberta, alvoMapa]);
  if (!p || !ctx) return null;
  const s = estado.porEdicao.get(edicao) ?? iniciar();
  function mudar(alteracao: Partial<Simulacao>, alvo?: number, vinculo = false) {
    const porEdicao = new Map(estado.porEdicao);
    porEdicao.set(edicao, { ...s, ...alteracao });
    guardar({ edicao, porEdicao });
    if (vinculo) visitar(n => n + 1);
    if (alvo !== undefined || alteracao.parte) focar({ alvo: alvo ?? 'secao' });
    else if (alteracao.aba) dialogo.current?.scrollTo(0, 0);
  }
  return <dialog ref={dialogo} aria-label="Pré-visualização do guia" className="previa-do-guia"
    onCancel={e => { e.preventDefault(); fechar(); }}>
    <AmbienteDaPrevia.Provider value={{ p, ctx, s, mudar, visita, locais, corrigir, diagnosticos: diagnostico.diagnosticos }}>
      <div className="barra-previa">
        <button className="botao" onClick={fechar}>Voltar à edição</button>
        <strong>Simulação do Studio</strong>
        {p.validas.length ? <label>Edição
          <select value={edicao} onChange={e => {
            const nova = e.currentTarget.value;
            const porEdicao = new Map(estado.porEdicao);
            if (!porEdicao.has(nova)) porEdicao.set(nova, { ...iniciar(), aba: s.aba });
            guardar({ edicao: nova, porEdicao });
            dialogo.current?.scrollTo(0, 0);
          }}>
            {p.validas.map(v => <option key={id(v)} value={id(v)}>{texto(v.rotulo)}</option>)}
          </select>
        </label> : <Pendencia caminho="/ficha/edicoes">Sem edição válida</Pendencia>}
        <Diagnosticos />
        <button className="botao" onClick={() => {
          guardar({ edicao, porEdicao: new Map() });
          reiniciar(n => n + 1);
          dialogo.current?.scrollTo(0, 0);
        }}>Reiniciar simulação</button>
      </div>
      <Limite key={edicao + '/' + reinicios} fechar={fechar}>
        <Ficha />
      </Limite>
    </AmbienteDaPrevia.Provider>
  </dialog>;
}
