export const conferencias = {
  precisao: 'Precisão das informações',
  conquistas: 'Nomes e descrições das conquistas',
  perdiveis: 'Avisos de perdíveis',
  retorno: 'Pontos de não retorno',
  instrucoes: 'Clareza das instruções',
  colecionaveis: 'Colecionáveis e localização dos itens',
  referencias: 'Referências entre conteúdos',
  fontes: 'Fontes consultadas',
  creditos: 'Créditos e atribuições de mídia',
  autorizacao: 'Autorizações de uso',
  plataformas: 'Informações específicas de cada plataforma',
};

export type Conferencia = keyof typeof conferencias;
export const criterios = Object.keys(conferencias) as Conferencia[];

export function revisaoEditorialValida(valor: unknown) {
  return valor === undefined || Array.isArray(valor) && new Set(valor).size === valor.length
    && valor.every(campo => typeof campo === 'string' && Object.hasOwn(conferencias, campo));
}
