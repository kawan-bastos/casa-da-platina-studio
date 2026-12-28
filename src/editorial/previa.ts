import { ehIdentificador, ehTexto } from '../validacao-do-guia-online.ts';
import { aplica, fichaDe, ids, itens, objetoOuVazio, plataformas, texto, verificarChaves } from './editores.ts';
import { indexarReferencias } from './checklist.ts';
import { objeto, type Json, type ObjetoJson } from './json.ts';
import type { DadosDoGuia } from './projeto.ts';
import { chave } from './roteiro.ts';

export type Registro = ObjetoJson;
export type Aba = 'geral' | 'conquistas' | 'guia' | 'mapa';
export type Parte = 'preparacao' | 'roteiro' | 'objetivos' | 'checklist' | 'fontes';
export type Spoilers = 'sem_spoilers' | 'baseado_no_progresso' | 'completo';

export type Simulacao = {
  aba: Aba;
  parte: Parte;
  expansao: string;
  capitulo?: number;
  atual?: string;
  passo?: number;
  lista?: number;
  item?: number;
  meta?: number;
  ponto?: number;
  regiao?: number;
  spoilers: Spoilers;
  ocultar: boolean;
  conquistas: ReadonlySet<string>;
  itens: ReadonlySet<string>;
  pontos: ReadonlySet<string>;
};

export function iniciar(): Simulacao {
  return {
    aba: 'geral', parte: 'preparacao', expansao: '', spoilers: 'sem_spoilers', ocultar: true,
    conquistas: new Set(), itens: new Set(), pontos: new Set(),
  };
}

export const id = (r: Registro) => texto(r.id);
export const identificador = (r: Registro) => texto(r.identificador);
export const titulo = (r: Registro) => texto(r.titulo).trim() || 'Título pendente';

// Um identificador ambíguo continua visível, mas não é um destino de navegação.
function indexar(registros: Registro[], chaveDoRegistro = id) {
  const indice = new Map<string, Registro>();
  const repetidos = new Set<string>();
  for (const registro of registros) {
    const valor = chaveDoRegistro(registro);
    if (!ehIdentificador(valor) || repetidos.has(valor)) continue;
    if (indice.has(valor)) {
      repetidos.add(valor);
      indice.delete(valor);
    } else indice.set(valor, registro);
  }
  return indice;
}

export function projetarPrevia(dados: DadosDoGuia) {
  const ficha = fichaDe(dados);
  const preparo = objetoOuVazio(ficha.preparacao);
  const catalogo = dados.catalogo ?? {};
  const resumo = objetoOuVazio(catalogo.ficha);
  const mapa = objetoOuVazio(dados.mapa?.mapa);
  const caminhos = new Map<Registro, string>();
  const invalidos: string[] = [];
  function ler(valor: Json | undefined, caminho: string) {
    const registros: Registro[] = [];
    if (valor === undefined) return registros;
    if (!Array.isArray(valor)) invalidos.push(caminho);
    else valor.forEach((r, i) => {
      const alvo = caminho + '/' + i;
      if (!objeto(r)) invalidos.push(alvo);
      else {
        caminhos.set(r, alvo);
        registros.push(r);
      }
    });
    return registros;
  }
  const caminho = (r: Registro) => caminhos.get(r) ?? '/ficha';
  if (dados.guia.ficha !== undefined && !objeto(dados.guia.ficha)) invalidos.push('/ficha');
  if (ficha.preparacao !== undefined && !objeto(ficha.preparacao)) invalidos.push('/ficha/preparacao');
  if (dados.mapa && !objeto(dados.mapa.mapa)) invalidos.push('/mapa');
  const edicoes = ler(ficha.edicoes, '/ficha/edicoes');
  const porEdicao = indexar(edicoes);
  const validas = edicoes.filter(e => porEdicao.get(id(e)) === e && ehTexto(e.rotulo)
    && Object.hasOwn(plataformas, texto(e.plataforma)));
  for (const e of edicoes) if (!validas.includes(e)) invalidos.push(caminho(e));
  const expansoes = ler(ficha.expansoes, '/ficha/expansoes');
  const capitulos = ler(ficha.capitulos, '/ficha/capitulos');
  const porCapitulo = indexar(capitulos);
  const passos = new Map<Registro, Registro[]>();
  const porPasso = new Map<Registro, Map<string, Registro>>();
  const ordem = new Map<string, number>();
  capitulos.forEach((c, i) => {
    const etapas = ler(c.passos, caminho(c) + '/passos');
    passos.set(c, etapas);
    porPasso.set(c, indexar(etapas));
    if (porCapitulo.get(id(c)) === c) ordem.set(id(c), i);
  });
  const conquistas = ler(ficha.conquistas, '/ficha/conquistas');
  const listas = ler(ficha.listas, '/ficha/listas');
  const dono = new Map<Registro, Registro>();
  const itensDe = new Map<Registro, Registro[]>();
  for (const lista of listas) {
    const linhas = ler(lista.itens, caminho(lista) + '/itens');
    itensDe.set(lista, linhas);
    for (const item of linhas) dono.set(item, lista);
  }
  const regioes = ler(mapa.regioes, '/mapa/regioes');
  const camadas = ler(mapa.camadas, '/mapa/camadas');
  const pontos = new Map<Registro, Registro[]>();
  const regiaoDe = new Map<Registro, Registro>();
  const locais = new Map<Registro, Registro[]>();
  const locaisPorMeta = new Map<string, Registro[]>();
  function vincular<T>(indice: Map<T, Registro[]>, alvo: T, ponto: Registro) {
    const valores = indice.get(alvo) ?? [];
    if (valores.at(-1) !== ponto) valores.push(ponto);
    indice.set(alvo, valores);
  }
  for (const regiao of regioes) {
    const marcadores = ler(regiao.marcadores, caminho(regiao) + '/marcadores');
    pontos.set(regiao, marcadores);
    for (const ponto of marcadores) {
      regiaoDe.set(ponto, regiao);
      for (const meta of ids(ponto.conquistas)) vincular(locaisPorMeta, meta, ponto);
      for (const ref of [ponto, ...itens(ponto.passosRelacionados)]) {
        const c = porCapitulo.get(texto(ref.capitulo));
        if (!c) continue;
        vincular(locais, c, ponto);
        const passo = porPasso.get(c)?.get(texto(ref.passo));
        if (passo) vincular(locais, passo, ponto);
      }
    }
  }
  const refs = indexarReferencias(ficha.conquistas, ficha.capitulos, mapa);
  const porLista = indexar(listas);
  const porItem = indexar([...dono.keys()]);
  const porMeta = indexar(conquistas);
  const porExpansao = indexar(expansoes);
  const porPonto = indexar([...regiaoDe.keys()], identificador);
  const porCamada = indexar(camadas, identificador);
  function conferir(r: Registro, campo: string, alvos: Map<string, Registro>) {
    const valor = r[campo];
    if (valor === undefined) return;
    const alvo = caminho(r) + '/' + campo;
    if (!Array.isArray(valor)) invalidos.push(alvo);
    else valor.forEach((v, i) => {
      if (!alvos.has(texto(v))) invalidos.push(alvo + '/' + i);
    });
  }
  for (const meta of conquistas) {
    conferir(meta, 'edicoes', porEdicao);
    conferir(meta, 'listas', porLista);
    const c = porCapitulo.get(texto(meta.capitulo));
    if (!c) invalidos.push(caminho(meta) + '/capitulo');
    else conferir(meta, 'passos', porPasso.get(c)!);
    if (meta.expansao !== undefined && !porExpansao.has(texto(meta.expansao))) invalidos.push(caminho(meta) + '/expansao');
  }
  for (const lista of listas) conferir(lista, 'edicoes', porEdicao);
  for (const c of capitulos) {
    conferir(c, 'listas', porLista);
    for (const passo of passos.get(c)!) conferir(passo, 'itens', porItem);
  }
  for (const ponto of regiaoDe.keys()) {
    conferir(ponto, 'conquistas', porMeta);
    conferir(ponto, 'itens', porItem);
    conferir(ponto, 'destinosNoMapa', porPonto);
    if (!porCamada.has(texto(ponto.camada))) invalidos.push(caminho(ponto) + '/camada');
  }
  return {
    ficha, preparo, catalogo, resumo, mapa, caminho, invalidos, validas, expansoes, capitulos, porCapitulo, passos,
    porPasso, ordem, conquistas, listas, dono, itensDe, regioes, camadas, pontos, regiaoDe, locais, locaisPorMeta, refs,
    porExpansao, porMeta, porLista, porItem, porPonto, porCamada,
    temMapa: Boolean(dados.mapa || objetoOuVazio(catalogo.mapa).formato === 2),
    capa: texto(resumo.imagem ?? ficha.capa), arte: texto(resumo.arte ?? ficha.arte),
    capturas: ler(ficha.capturas, '/ficha/capturas'),
    blocos: ler(preparo.blocos, '/ficha/preparacao/blocos'),
    plano: ler(preparo.plano, '/ficha/preparacao/plano'),
    informacoes: ler(ficha.informacoes, '/ficha/informacoes'),
    fontes: ler(ficha.fontes, '/ficha/fontes'),
    atualizacoes: ler(ficha.atualizacoes, '/ficha/atualizacoes'),
  };
}

export type Previa = ReturnType<typeof projetarPrevia>;

export function contexto(p: Previa, edicao?: Registro) {
  const aplicavel = (r: Registro) => edicao ? aplica(r, edicao) : r.edicoes === undefined;
  const conferirSteam = edicao?.plataforma === 'steam' ? verificarChaves(edicao) : undefined;
  const metas = p.conquistas.filter(aplicavel);
  const listas = p.listas.filter(aplicavel);
  const grupos = new Map<string, Registro[]>();
  const totaisPorCapitulo = new Map<string, number>();
  for (const meta of p.conquistas) {
    const c = texto(meta.capitulo);
    totaisPorCapitulo.set(c, (totaisPorCapitulo.get(c) ?? 0) + 1);
  }
  const porCapitulo = new Map<Registro, Registro[]>();
  const porPasso = new Map<Registro, Registro[]>();
  function adicionar<T>(indice: Map<T, Registro[]>, alvo: T, meta: Registro) {
    const grupo = indice.get(alvo) ?? [];
    grupo.push(meta);
    indice.set(alvo, grupo);
  }
  for (const meta of metas) {
    adicionar(grupos, texto(meta.expansao), meta);
    const c = p.porCapitulo.get(texto(meta.capitulo));
    if (!c) continue;
    adicionar(porCapitulo, c, meta);
    const ultimo = ids(meta.passos).at(-1);
    const passo = ultimo && p.porPasso.get(c)?.get(ultimo);
    if (passo) adicionar(porPasso, passo, meta);
  }
  const alvo = p.porMeta.get(texto(edicao?.platina));
  const platina = alvo && !alvo.expansao && aplicavel(alvo) ? alvo : undefined;
  const base = (grupos.get('') ?? []).filter(m => m !== platina);
  const expansoes = p.expansoes.filter(e => p.porExpansao.get(id(e)) === e && grupos.has(id(e)));
  const itensVisiveis = new Set(listas.flatMap(l => p.itensDe.get(l) ?? []));
  return { edicao, metas, listas, grupos, porCapitulo, porPasso, base, platina, expansoes, itensVisiveis, aplicavel,
    totaisPorCapitulo, conferirSteam };
}

export type Contexto = ReturnType<typeof contexto>;

export function revelar(p: Previa, s: Simulacao, capitulo: string) {
  if (s.spoilers === 'completo') return true;
  const ordem = p.ordem.get(capitulo);
  return s.spoilers === 'baseado_no_progresso' && ordem !== undefined
    && (p.ordem.get(s.atual ?? '') ?? -1) >= ordem;
}

export function reconciliar(p: Previa, ctx: Contexto, s: Simulacao): Simulacao {
  const manter = (marcados: ReadonlySet<string>, indice: Map<string, Registro>, aceita: (r: Registro) => boolean) =>
    new Set([...marcados].filter(v => {
      const r = indice.get(v);
      return r && aceita(r);
    }));
  const buscar = (registros: Registro[], alvo?: number) => alvo === undefined ? undefined : registros.find(r => chave(r) === alvo);
  const c = buscar(p.capitulos, s.capitulo);
  const lista = buscar(ctx.listas, s.lista);
  const meta = buscar(ctx.metas, s.meta);
  const regiao = buscar(p.regioes, s.regiao);
  const expansao = ctx.expansoes.some(e => id(e) === s.expansao) ? s.expansao : '';
  return {
    ...s, expansao, aba: s.aba === 'mapa' && !p.temMapa ? 'geral' : s.aba,
    parte: (s.parte === 'checklist' && !ctx.listas.length) || (s.expansao && !expansao) ? 'preparacao' : s.parte,
    atual: p.ordem.has(s.atual ?? '') ? s.atual : undefined,
    capitulo: c && chave(c), passo: c && buscar(p.passos.get(c)!, s.passo) && s.passo,
    lista: lista && chave(lista), item: lista && buscar(p.itensDe.get(lista)!, s.item) && s.item,
    meta: meta && texto(meta.expansao) === expansao ? s.meta : undefined,
    regiao: regiao && chave(regiao), ponto: regiao && buscar(p.pontos.get(regiao)!, s.ponto) && s.ponto,
    conquistas: manter(s.conquistas, p.porMeta, ctx.aplicavel),
    itens: manter(s.itens, p.porItem, item => ctx.itensVisiveis.has(item)),
    pontos: manter(s.pontos, p.porPonto, () => true),
  };
}

export function alternar(marcados: ReadonlySet<string>, valor: string) {
  const novo = new Set(marcados);
  if (novo.has(valor)) novo.delete(valor);
  else novo.add(valor);
  return novo;
}
