import { Component, createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { arquivoDaImagem, type ImagemLocal } from '../../editorial/biblioteca.ts';
import { ids, texto } from '../../editorial/editores.ts';
import { id, identificador, titulo, type Contexto, type Previa, type Registro, type Simulacao } from '../../editorial/previa.ts';
import { chave } from '../../editorial/roteiro.ts';
import { destinoDoDiagnostico, type Diagnostico } from '../../editorial/validacao.ts';
import { ehMidiaDeGuiaOficial } from '../../midias-dos-guias-oficiais.ts';

type Ambiente = {
  p: Previa;
  ctx: Contexto;
  s: Simulacao;
  locais: Map<string, ImagemLocal>;
  diagnosticos: Diagnostico[];
  visita: number;
  corrigir: (caminho?: string, d?: Diagnostico) => void;
  mudar: (alteracao: Partial<Simulacao>, foco?: number, vinculo?: boolean) => void;
};

export const AmbienteDaPrevia = createContext<Ambiente | null>(null);
export const usarPrevia = () => useContext(AmbienteDaPrevia)!;

export class Limite extends Component<{ children: ReactNode; fechar?: () => void }, { falhou: boolean }> {
  state = { falhou: false };
  static getDerivedStateFromError() { return { falhou: true }; }
  render() {
    return this.state.falhou ? <div role="alert">
      <p>Limitação da prévia. O Studio não conseguiu apresentar este conteúdo.</p>
      {this.props.fechar && <button className="botao" onClick={this.props.fechar}>Voltar à edição</button>}
    </div> : this.props.children;
  }
}

export function Pendencia({ caminho, children }: { caminho: string; children: ReactNode }) {
  const { diagnosticos, corrigir } = usarPrevia();
  const d = diagnosticos.find(v => v.caminho === caminho || v.caminho?.startsWith(caminho + '/'));
  return <span className="pendencia-previa">{children}{' '}
    <button className="atalho" onClick={() => corrigir(d?.caminho ?? caminho, d)}>
      {d ? 'Ver diagnóstico' : 'Editar'}
    </button>
  </span>;
}

export function Diagnosticos() {
  const { diagnosticos, corrigir, p } = usarPrevia();
  const problemas = diagnosticos.filter(d => d.nivel !== 'Informação');
  const caminhos = new Set(problemas.map(d => d.caminho));
  const invalidos = p.invalidos.filter(caminho => !caminhos.has(caminho));
  return <details className="diagnosticos-previa">
    <summary>Validação ({problemas.length + invalidos.length})</summary>
    <div>
      {problemas.map((d, i) => <p key={i}>
        <strong>{d.nivel} · {d.origem}</strong> {d.mensagem}{' '}
        {destinoDoDiagnostico(d) && <button className="atalho" onClick={() => corrigir(d.caminho, d)}>Corrigir</button>}
      </p>)}
      {invalidos.map(caminho => <p key={caminho}><Pendencia caminho={caminho}>Campo ou vínculo inválido · {caminho}</Pendencia></p>)}
      <button className="botao" onClick={() => corrigir()}>Abrir Validação</button>
    </div>
  </details>;
}

export function Paragrafos({ valor, caminho }: { valor: Registro[string]; caminho: string }) {
  const linhas = ids(valor);
  return <>
    {linhas.map((linha, i) => <p key={i}>{linha}</p>)}
    {(!linhas.length || !Array.isArray(valor) || linhas.length !== valor.length) &&
      <Pendencia caminho={caminho}>{valor === undefined || !linhas.length && Array.isArray(valor) && !valor.length
        ? 'Texto pendente.' : 'Texto inválido.'}</Pendencia>}
  </>;
}

type PropsImagem = { referencia: string; descricao: string; classe?: string };

export function Imagem(props: PropsImagem) {
  return <ImagemDoGuia key={props.referencia} {...props} />;
}

function ImagemDoGuia({ referencia, descricao, classe = '' }: PropsImagem) {
  const { locais } = usarPrevia();
  const local = locais.get(referencia);
  const caixa = useRef<HTMLDivElement>(null);
  const [visivel, exibir] = useState(false);
  const [remota, carregar] = useState(false);
  const [url, definirUrl] = useState('');
  const [erro, falhou] = useState(false);
  useEffect(() => {
    if (!local || !caixa.current || visivel) return;
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada.isIntersecting) exibir(true);
    }, { rootMargin: '160px' });
    observador.observe(caixa.current);
    return () => observador.disconnect();
  }, [local, visivel]);
  useEffect(() => {
    if (!local || !visivel) return;
    try {
      const temporaria = URL.createObjectURL(arquivoDaImagem(local));
      definirUrl(temporaria);
      return () => URL.revokeObjectURL(temporaria);
    } catch { falhou(true); }
  }, [local, visivel]);
  const permitida: boolean = ehMidiaDeGuiaOficial(referencia);
  const origem = local ? url : remota && permitida ? referencia : '';
  return <div ref={caixa} className={'imagem-guia ' + classe}>
    {erro ? <small role="status">Imagem indisponível{remota && ' · confira a conexão'}</small> :
      origem ? <img src={origem} alt={descricao} loading="lazy" referrerPolicy="no-referrer"
          onError={() => falhou(true)} /> :
      local ? null :
      permitida ? <button className="atalho" aria-label={'Carregar pela internet · ' + descricao}
        onClick={() => carregar(true)}>Carregar pela internet</button> :
      <small>{!referencia ? descricao + ' pendente' : referencia.startsWith('studio:') ? 'Imagem ausente do projeto' : 'Endereço inválido'}</small>}
  </div>;
}

export function Foto({ foto }: { foto: Registro }) {
  const descricao = texto(foto.descricao);
  return <figure>
    <Imagem referencia={texto(foto.imagem)} descricao={descricao || 'Imagem'} />
    <figcaption>{descricao || 'Descrição pendente'}</figcaption>
  </figure>;
}

export function LinkRoteiro({ capitulo, passo, caminho, origem }: { capitulo: string; passo?: string; caminho: string; origem?: Registro }) {
  const { p, mudar } = usarPrevia();
  const c = p.porCapitulo.get(capitulo);
  const etapa = origem ?? (c && passo !== undefined ? p.porPasso.get(c)?.get(passo) : undefined);
  if (!c || passo !== undefined && !etapa || origem && !p.passos.get(c)?.includes(origem)) return <Pendencia caminho={caminho}>
    Destino indisponível · {capitulo || 'Capítulo pendente'}{passo && ' / ' + passo}
  </Pendencia>;
  return <button className="atalho" onClick={() => mudar({
    aba: 'guia', parte: 'roteiro', capitulo: chave(c), passo: etapa && chave(etapa),
  }, chave(etapa ?? c), true)}>Ver no roteiro · {titulo(etapa ?? c)}</button>;
}

export function LinkChecklist({ referencia, item, caminho }: { referencia: string; item?: boolean; caminho: string }) {
  const { p, ctx, mudar } = usarPrevia();
  const alvo = (item ? p.porItem : p.porLista).get(referencia);
  if (!alvo) return <Pendencia caminho={caminho}>Checklist · referência indisponível {referencia}</Pendencia>;
  const lista = item ? p.dono.get(alvo)! : alvo;
  if (!ctx.aplicavel(lista)) return <small>{titulo(lista)} · fora desta edição</small>;
  return <button className="atalho" onClick={() => mudar({
    aba: 'guia', parte: 'checklist', lista: chave(lista), item: item ? chave(alvo) : undefined,
  }, chave(alvo), true)}>{item ? texto(alvo.texto) || 'Item pendente' : titulo(alvo)} · Checklist</button>;
}

export function LinkMeta({ meta }: { meta: Registro }) {
  const { p, s, mudar } = usarPrevia();
  const expansao = texto(meta.expansao);
  if (p.porMeta.get(id(meta)) !== meta || expansao && !p.porExpansao.has(expansao)) {
    return <Pendencia caminho={p.caminho(meta)}>{titulo(meta)} · vínculo inválido</Pendencia>;
  }
  return <button className="atalho" onClick={() => mudar({
    aba: 'guia', parte: 'objetivos', expansao, meta: chave(meta),
  }, chave(meta), true)}>{titulo(meta)}{s.conquistas.has(id(meta)) && ' · Desbloqueada'}</button>;
}

export function LinkMapa({ ponto }: { ponto: Registro }) {
  const { p, mudar } = usarPrevia();
  const regiao = p.regiaoDe.get(ponto)!;
  if (p.porPonto.get(identificador(ponto)) !== ponto) return <Pendencia caminho={p.caminho(ponto)}>
    Marcador inválido
  </Pendencia>;
  return <button className="atalho" onClick={() => mudar({
    aba: 'mapa', regiao: chave(regiao), ponto: chave(ponto),
  }, chave(ponto), true)}>Ver no mapa · {titulo(ponto)}</button>;
}

export function Pagina<T>({ registros, render }: { registros: T[]; render: (r: T, i: number) => ReactNode }) {
  const [limite, mostrar] = useState(40);
  return <>
    {registros.slice(0, limite).map(render)}
    {registros.length > limite && <button className="botao" onClick={() => mostrar(limite + 40)}>Mostrar mais</button>}
  </>;
}
