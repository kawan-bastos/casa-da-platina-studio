import { objetoOuVazio, registros, texto } from './editores.ts';
import { camposInformacoes, lerInformacoes, valorEm } from './intercambio-informacoes.ts';
import { escreverIntercambio } from './intercambio-roteiro.ts';
import { campos, jogo } from './exportar-roteiro.ts';
import { dadosEditaveis, revisarInformacoes } from './lote-informacoes.ts';
import { objeto, type Json, type ObjetoJson } from './json.ts';
import type { ProjetoDeGuia } from './projeto.ts';

const camposPorRegistro: Record<string, string[]> = {
  'catalogo.estimativas.dificuldade': ['minimo', 'maximo'],
  'catalogo.estimativas.tempo': ['minimo', 'maximo'],
  'catalogo.ficha.fonteDaDificuldade': ['nome', 'url'],
  'ficha.informacoes': ['titulo', 'texto'],
  'ficha.preparacao.blocos': ['titulo', 'paragrafos', 'grupo'],
  'ficha.preparacao.plano': ['titulo', 'paragrafos'],
  'ficha.capturas': ['imagem', 'descricao'],
  'ficha.fontes': ['titulo', 'endereco', 'provedor', 'grupo'],
  'ficha.atualizacoes': ['titulo', 'endereco', 'data', 'resumo'],
};

function privado(valor: Json): boolean {
  if (Array.isArray(valor)) return valor.some(privado);
  if (objeto(valor)) return Object.values(valor).some(privado);
  return typeof valor === 'string' && /(?:\b[a-z]:[\\/]|\\\\|\/(?:home|Users|var|tmp|mnt)\/|file:|data:|blob:|;base64,|[A-Za-z0-9+/]{128,})/i.test(valor);
}

export function camposDisponiveis(p: ProjetoDeGuia) {
  const dados = dadosEditaveis(p);
  return camposInformacoes.filter(c => valorEm(dados, c.caminho) !== undefined);
}

export function exportarInformacoes(p: ProjetoDeGuia, selecao: Set<string>) {
  const avisos: string[] = [];
  const identidade = jogo(p);
  if (privado(identidade)) throw new Error('Revise o título do jogo antes de exportar.');
  const dados: ObjetoJson = { formato: 'informacoes', versao: 1, jogo: identidade };
  for (const campo of camposDisponiveis(p)) {
    const { caminho, rotulo } = campo;
    if (!selecao.has(caminho)) continue;
    const bruto = valorEm(dadosEditaveis(p), caminho)!;
    const lista = campo.lista && Array.isArray(bruto) ? bruto : [bruto];
    const valores: Json[] = [];
    for (const [i, item] of lista.entries()) {
      const valor = objeto(item) && camposPorRegistro[caminho] ? campos(item, camposPorRegistro[caminho]) : item;
      if (!campo.validar(valor) || privado(valor) || campo.lista && !Array.isArray(bruto)) {
        avisos.push(rotulo + (campo.lista ? ' ' + (i + 1) : '') + ' · Omitido por conteúdo incompleto, inválido ou privado.');
        continue;
      }
      const ref = texto(objetoOuVazio(valor).imagem ?? valor);
      if ((campo.secao === 'Imagens' || caminho === 'ficha.capturas') && ref.startsWith('studio:')) {
        if (!p.biblioteca?.some(m => m.referencia === ref && 'dados' in m)) {
          avisos.push(rotulo + ' · Imagem local ausente. Referência omitida.');
          continue;
        }
        avisos.push(rotulo + ' · A referência local exige a mesma biblioteca. O arquivo contém apenas o identificador.');
      }
      valores.push(valor);
    }
    if (!valores.length) continue;
    const partes = caminho.split('.');
    const chave = partes.pop()!;
    let pai = dados;
    for (const parte of partes) {
      pai[parte] ??= {};
      pai = objetoOuVazio(pai[parte]);
    }
    pai[chave] = campo.lista ? valores : valores[0];
  }
  if (!dados.catalogo && !dados.ficha) throw new Error('Selecione ao menos um campo válido, preenchido e compartilhável.');
  for (const grupo of ['edicoes', 'expansoes'] as const) {
    const registrosAtuais = registros(p.rascunho, grupo);
    if (!registrosAtuais.length) continue;
    const refs = registrosAtuais.map(r => campos(r, grupo === 'edicoes' ? ['id', 'rotulo', 'plataforma'] : ['id', 'titulo']));
    if (privado(refs)) throw new Error('Revise os rótulos de edições e expansões antes de exportar.');
    objetoOuVazio(dados.jogo)[grupo] = refs;
  }
  const conteudo = escreverIntercambio(dados);
  const revisao = revisarInformacoes(p, lerInformacoes(conteudo));
  for (const item of revisao.propostas) {
    if (item.bloqueio && item.bloqueio !== 'Já consta no projeto.' && !item.bloqueio.startsWith('Referência ou conteúdo já cadastrado')) {
      avisos.push(item.campo.rotulo + ' · ' + item.bloqueio);
    }
  }
  return { conteudo, avisos };
}
