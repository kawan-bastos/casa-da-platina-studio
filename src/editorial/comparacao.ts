import { alterarCampos, fichaDe, itens, nome, objetoOuVazio, texto } from './editores.ts';
import { jsonEquivalente, type ObjetoJson, type Json } from './json.ts';
import type { DadosDoGuia } from './projeto.ts';
import type { Midia } from './biblioteca.ts';

export type Alteracao = { grupo: string; nome: string; tipo: 'Novo' | 'Alterado' | 'Removido' | 'Reordenado' };

export function compararConteudo(atual: DadosDoGuia, anterior: DadosDoGuia, indice: Midia[]) {
  const alteracoes: Alteracao[] = [];
  const a = fichaDe(atual);
  const b = fichaDe(anterior);
  function comparar(grupo: string, valor: Json, anterior: Json) {
    if (!jsonEquivalente(valor, anterior)) alteracoes.push({ grupo, nome: grupo, tipo: 'Alterado' });
  }
  function registros(grupo: string, novos: ObjetoJson[], antigos: ObjetoJson[], filhos?: 'passos' | 'itens') {
    const identificar = (r: ObjetoJson, i: number) => texto(r.id ?? r.identificador) || '#' + i;
    const antes = new Map(antigos.map((r, i) => [identificar(r, i), r]));
    const ordem = [...antes.keys()];
    const presentes: string[] = [];
    novos.forEach((r, i) => {
      const id = identificar(r, i);
      const antigo = antes.get(id);
      const rotulo = nome(r) || texto(r.texto) || id;
      const campos = (v: ObjetoJson) => filhos ? alterarCampos(v, { [filhos]: undefined }) : v;
      if (!antigo) alteracoes.push({ grupo, nome: rotulo, tipo: 'Novo' });
      else {
        presentes.push(id);
        antes.delete(id);
        if (!jsonEquivalente(campos(r), campos(antigo))) alteracoes.push({ grupo, nome: rotulo, tipo: 'Alterado' });
      }
      if (filhos) registros(filhos === 'passos' ? 'Etapas' : r.colecionaveis ? 'Colecionáveis' : 'Itens',
        itens(r[filhos]), itens(antigo?.[filhos]));
    });
    if (ordem.filter(id => !antes.has(id)).some((id, i) => id !== presentes[i])) {
      alteracoes.push({ grupo, nome: grupo, tipo: 'Reordenado' });
    }
    for (const [id, antigo] of antes) {
      alteracoes.push({ grupo, nome: nome(antigo) || texto(antigo.texto) || id, tipo: 'Removido' });
    }
  }
  registros('Edições', itens(a.edicoes), itens(b.edicoes));
  registros('Expansões', itens(a.expansoes), itens(b.expansoes));
  registros('Conquistas', itens(a.conquistas), itens(b.conquistas));
  registros('Capítulos', itens(a.capitulos), itens(b.capitulos), 'passos');
  registros('Listas', itens(a.listas), itens(b.listas), 'itens');
  comparar('Plataformas', atual.catalogo?.plataformas ?? null, anterior.catalogo?.plataformas ?? null);
  const resumo = (d: DadosDoGuia) => alterarCampos(d.catalogo ?? {}, { plataformas: undefined, versao: undefined, mapa: undefined });
  comparar('Metadados do catálogo', resumo(atual), resumo(anterior));
  comparar('Preparação', a.preparacao ?? null, b.preparacao ?? null);
  const outros = (f: ObjetoJson) => alterarCampos(f, {
    edicoes: undefined, expansoes: undefined, conquistas: undefined, capitulos: undefined, listas: undefined,
    preparacao: undefined, fontes: undefined, creditosDeMidia: undefined, validacao: undefined, capturas: undefined,
  });
  comparar('Informações da ficha', outros(a), outros(b));
  comparar('Fontes e créditos', [a.fontes ?? null, a.creditosDeMidia ?? null, a.validacao ?? null],
    [b.fontes ?? null, b.creditosDeMidia ?? null, b.validacao ?? null]);
  comparar('Galeria', a.capturas ?? null, b.capturas ?? null);
  comparar('Mapa', atual.mapa?.mapa ?? null, anterior.mapa?.mapa ?? null);
  const referencias = (f: ObjetoJson) => [
    ...itens(f.conquistas).map(r => [r.id, r.capitulo, r.expansao, r.listas, r.passos, r.edicoes]),
    ...itens(f.capitulos).map(r => [r.id, r.expansao, r.listas, itens(r.passos).map(p => [p.id, p.itens])]),
    ...itens(f.listas).map(r => [r.id, r.edicoes]),
  ];
  comparar('Vínculos', referencias(a), referencias(b));
  for (const m of indice) {
    if (!m.usos.length) {
      if (m.importada) alteracoes.push({ grupo: 'Mídias', nome: m.nome, tipo: 'Removido' });
    } else if (!m.importada) alteracoes.push({ grupo: 'Mídias', nome: m.nome, tipo: 'Novo' });
    else if (m.usosAnteriores?.length !== m.usos.length || m.usos.some((u, i) => u.caminho !== m.usosAnteriores?.[i]?.caminho)) {
      alteracoes.push({ grupo: 'Mídias', nome: m.nome, tipo: 'Alterado' });
    }
  }
  const extras = (d: DadosDoGuia) => alterarCampos(d.guia, { ficha: undefined, versao: undefined, versao_esquema: undefined, id: undefined });
  comparar('Outros dados do guia', extras(atual), extras(anterior));
  comparar('Configuração do mapa', alterarCampos(objetoOuVazio(atual.catalogo?.mapa), { versao: undefined }),
    alterarCampos(objetoOuVazio(anterior.catalogo?.mapa), { versao: undefined }));
  const outrosDoMapa = (d: DadosDoGuia) => alterarCampos(d.mapa ?? {}, { mapa: undefined, versao: undefined, versao_esquema: undefined, id: undefined });
  comparar('Outros dados do mapa', outrosDoMapa(atual), outrosDoMapa(anterior));
  return alteracoes;
}
