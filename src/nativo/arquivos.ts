import { invoke, isTauri } from '@tauri-apps/api/core';
import type { ArquivosExportados } from '../editorial/intercambio.ts';

type ArquivoLido = { nome: string; texto: string };

export const emDesktop = isTauri();

export function selecionarArquivo(projeto = false) {
  return invoke<ArquivoLido | null>('ler_arquivo', { projeto });
}

export function salvarProjeto(texto: string, id?: string) {
  return invoke<string | null>('salvar_projeto', { texto, id });
}

export function exportarDados(dados: ArquivosExportados) {
  return invoke<string | null>('exportar_dados', { dados });
}

export function marcarPendente(pendente: boolean) {
  return invoke<void>('marcar_pendente', { pendente });
}
