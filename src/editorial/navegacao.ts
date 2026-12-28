import type { Secao } from './editores.ts';
import { objeto, type Json } from './json.ts';
import type { DadosDoGuia } from './projeto.ts';

export const secoes: Record<Secao, string> = {
  geral: 'Informações gerais',
  edicoes: 'Plataformas e edições',
  expansoes: 'Expansões',
  preparacao: 'Antes de começar',
  roteiro: 'Roteiro',
  checklist: 'Checklist',
  conquistas: 'Conquistas',
  mapas: 'Mapas',
  midias: 'Mídias',
  fontes: 'Fontes e créditos',
  validacao: 'Validação',
  publicacao: 'Publicação',
};

export function editorDoCaminho(caminho: string): Secao | undefined {
  const [, raiz, campo] = caminho.split('/');
  if (raiz === 'mapa' || raiz === 'catalogo' && campo === 'mapa') return 'mapas';
  if (raiz === 'catalogo') return campo === 'plataformas' ? 'edicoes' : 'geral';
  if (raiz === 'guia') return 'geral';
  if (raiz !== 'ficha') return;
  switch (campo) {
    case 'edicoes': case 'expansoes': case 'conquistas': case 'preparacao': return campo;
    case 'listas': return 'checklist';
    case 'capitulos': return 'roteiro';
    case 'capturas': case 'justificativaDasCapturas': return 'midias';
    case 'fontes': case 'creditosDeMidia': case 'validacao': return 'fontes';
    default: return 'geral';
  }
}

// Os índices do contrato são posições no JSON bruto, inclusive quando há registros inválidos.
export function valorNoCaminho(dados: DadosDoGuia, caminho: string): Json | undefined {
  const partes = caminho.split('/').slice(1);
  const raiz = partes[0];
  const fonte = raiz === 'catalogo' ? dados.catalogo : raiz === 'mapa' ? dados.mapa : dados.guia;
  if (raiz === 'catalogo' || raiz === 'guia') partes.shift();
  return partes.reduce<Json | undefined>((atual, campo) => {
    if (Array.isArray(atual)) return atual[Number(campo)];
    if (objeto(atual) && Object.hasOwn(atual, campo)) return atual[campo];
  }, fonte);
}
