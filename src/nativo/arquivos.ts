import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { ArquivosExportados } from '../editorial/intercambio.ts';
import type { Contribuicao } from '../editorial/publicacao.ts';
import type { Gravacao, Persistencia } from '../editorial/sessao.ts';

type ArquivoLido = { nome: string; texto: string };
export type ProjetoAberto = { arquivo: ArquivoLido; caminho: string | null };
export type Registro = { id: string; titulo: string; data: number; caminho: string | null };
export type Recente = { titulo: string; data: number; caminho: string; disponivel: boolean };
export type DadosDoInicio = { recentes: Recente[]; recuperacoes: Registro[]; invalidas: number };

export const emDesktop = isTauri();

export function selecionarImagem() {
  return invoke<{ nome: string; dados: string } | null>('selecionar_imagem');
}

export function copiarImagem(nome: string, dados: string) {
  return invoke<boolean>('copiar_imagem', { nome, dados });
}

export function selecionarArquivo(conquistas = false) {
  return invoke<ArquivoLido | null>('ler_arquivo', { conquistas });
}

export function exportarConquistas(texto: string, csv: boolean) {
  return invoke<string | null>('exportar_conquistas', { texto, csv });
}

export function salvarIntercambio(texto: string, tipo: 'roteiro' | 'contexto' | 'checklist' | 'marcadores' | 'informacoes') {
  return invoke<string | null>('exportar_conquistas', { texto, csv: false, tipo });
}

export function selecionarProjeto(sessao: string) {
  return invoke<ProjetoAberto | null>('selecionar_projeto', { sessao });
}

export const persistencia: Persistencia = {
  gravarRecuperacao: (dados) => invoke<void>('gravar_recuperacao', dados),
  gravarProjeto: (pedido) => invoke<Gravacao | null>('salvar_projeto', { pedido }),
};

type Operacoes = {
  inicio: [Record<never, never>, DadosDoInicio];
  abrirRecente: [{ sessao: string; caminho: string }, ProjetoAberto];
  registrarRecente: [{ sessao: string; titulo: string; anterior?: string }, void];
  removerRecente: [{ caminho?: string }, void];
  recuperar: [{ sessao: string }, ProjetoAberto];
  abrirOriginal: [{ sessao: string; recuperacao: string }, ProjetoAberto];
  encerrar: [{ sessao: string; descartar: boolean }, void];
  historico: [{ sessao: string }, Registro[]];
  restaurar: [{ sessao: string; snapshot: string; titulo: string; atual: string }, string];
};

export function gerenciar<T extends keyof Operacoes>(acao: T, dados: Operacoes[T][0]) {
  return invoke<Operacoes[T][1]>('gerenciar', { pedido: { acao, ...dados } });
}

export function exportarDados(dados: ArquivosExportados) {
  return invoke<string | null>('exportar_dados', { dados });
}

export function exportarContribuicao(dados: Contribuicao) {
  return invoke<string | null>('exportar_contribuicao', { dados });
}

export function visualizarGuia(pedido: string, trocar: boolean) {
  return invoke<boolean>('visualizar_guia', { pedido, trocar });
}

export function ouvirFechamento(fechar: () => void) {
  return listen('studio-fechar-solicitado', fechar);
}

export function fecharStudio() {
  return invoke<void>('fechar_studio');
}
