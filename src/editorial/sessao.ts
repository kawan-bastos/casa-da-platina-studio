import { identificarGuia, revisaoDoContrato, serializarProjeto, type Projeto } from './projeto.ts';

export const PAUSA_AUTOSAVE = 1_500;
export const INTERVALO_MAXIMO_AUTOSAVE = 8_000;

type Modo = 'automatico' | 'manual' | 'como';
export type Gravacao = { caminho: string; aviso: string | null };
export type ConteudoDaGravacao = { sessao: string; titulo: string; texto: string };
export type PedidoDeGravacao = ConteudoDaGravacao & {
  selecionarDestino: boolean;
  automatico: boolean;
  idGuia?: string;
};

export type Persistencia = {
  gravarRecuperacao: (dados: ConteudoDaGravacao) => Promise<void>;
  gravarProjeto: (pedido: PedidoDeGravacao) => Promise<Gravacao | null>;
};

export function tituloDoProjeto(projeto: Projeto) {
  if (projeto.tipo === 'leitura') return projeto.origem;
  const titulo = projeto.rascunho.catalogo?.titulo;
  return (typeof titulo === 'string' && titulo.trim()) || identificarGuia(projeto) || 'Guia importado';
}

export function mensagemDeErro(erro: unknown) {
  return erro instanceof Error ? erro.message : typeof erro === 'string' ? erro : 'A operação não pôde ser concluída.';
}

type Estado = {
  projeto: Projeto;
  caminho: string | null;
  recuperado: boolean;
  revisao: number;
  gravada: number;
  protegida: number;
  gravando: boolean;
  erro?: string;
  aviso?: string;
};

export class SessaoDeProjeto {
  readonly id: string;
  private persistencia?: Persistencia;
  private estado: Estado;
  private ouvintes = new Set<() => void>();
  private fila: Promise<unknown> = Promise.resolve();
  private gravacoes = 0;
  private temporizador?: ReturnType<typeof setTimeout>;
  private primeiraAlteracao?: number;
  private falhouNaRevisao?: number;
  modoComFalha?: Modo;
  private suspensa = false;
  private anteriores: Projeto[] = [];
  private seguintes: Projeto[] = [];

  get podeDesfazer() { return this.anteriores.length > 0; }
  get podeRefazer() { return this.seguintes.length > 0; }

  constructor(
    id: string,
    projeto: Projeto,
    caminho: string | null,
    recuperado: boolean,
    persistencia?: Persistencia,
  ) {
    this.id = id;
    this.persistencia = persistencia;
    this.estado = { projeto, caminho, recuperado, revisao: caminho ? 0 : 1, gravada: 0, protegida: recuperado ? 1 : 0, gravando: false };
    this.agendar();
  }

  ler = () => this.estado;

  ouvir = (ouvinte: () => void) => {
    this.ouvintes.add(ouvinte);
    return () => { this.ouvintes.delete(ouvinte); };
  };

  private publicar(estado: Partial<Estado>) {
    this.estado = { ...this.estado, ...estado };
    this.ouvintes.forEach((ouvinte) => ouvinte());
  }

  get semProtecao() {
    return this.estado.revisao > Math.max(this.estado.gravada, this.estado.protegida);
  }

  private get precisaSalvar() {
    const { caminho, revisao, gravada, protegida } = this.estado;
    return revisao > (caminho ? gravada : protegida);
  }

  alterar(projeto: Projeto) {
    if (projeto === this.estado.projeto) return;
    const anterior = this.estado.projeto;
    // As declarações correspondem ao conteúdo que o autor conferiu. Desfazer recupera ambas as partes.
    if (projeto.tipo === 'guia' && anterior.tipo === 'guia' && projeto.revisaoEditorial
      && projeto.revisaoEditorial === anterior.revisaoEditorial
      && (projeto.rascunho !== anterior.rascunho || projeto.biblioteca !== anterior.biblioteca
        || projeto.cartografia !== anterior.cartografia)) {
      projeto = { ...projeto, revisaoEditorial: undefined };
    }
    this.anteriores.push(this.estado.projeto);
    if (this.anteriores.length > 100) this.anteriores.shift();
    this.seguintes = [];
    this.aplicar(projeto);
  }

  desfazer() {
    const anterior = this.anteriores.pop();
    if (!anterior) return;
    this.seguintes.push(this.estado.projeto);
    this.aplicar(anterior);
  }

  refazer() {
    const seguinte = this.seguintes.pop();
    if (!seguinte) return;
    this.anteriores.push(this.estado.projeto);
    this.aplicar(seguinte);
  }

  private aplicar(projeto: Projeto) {
    this.primeiraAlteracao ??= Date.now();
    this.publicar({ projeto, revisao: this.estado.revisao + 1, erro: undefined });
    this.agendar();
  }

  suspender(suspensa: boolean) {
    this.suspensa = suspensa;
    this.agendar();
  }

  esperarGravacoes() {
    return this.fila;
  }

  private agendar() {
    clearTimeout(this.temporizador);
    if (!this.persistencia || this.suspensa || this.gravacoes || !this.precisaSalvar || this.falhouNaRevisao === this.estado.revisao) return;
    this.primeiraAlteracao ??= Date.now();
    const espera = Math.min(PAUSA_AUTOSAVE, INTERVALO_MAXIMO_AUTOSAVE - (Date.now() - this.primeiraAlteracao));
    this.temporizador = setTimeout(() => { void this.salvar('automatico'); }, Math.max(0, espera));
  }

  salvar(modo: Modo): Promise<Gravacao | null> {
    const persistencia = this.persistencia;
    if (!persistencia) return Promise.resolve(null);
    clearTimeout(this.temporizador);
    this.gravacoes++;
    const tarefa = this.fila.then(async () => {
      if (modo === 'automatico' && !this.precisaSalvar) return null;
      const { projeto, caminho, revisao, protegida } = this.estado;
      this.primeiraAlteracao = undefined;
      this.falhouNaRevisao = undefined;
      this.modoComFalha = undefined;
      this.publicar({ gravando: true, erro: undefined, aviso: undefined });
      try {
        const dados = { sessao: this.id, titulo: tituloDoProjeto(projeto), texto: serializarProjeto(projeto) };
        if (revisao > Math.max(this.estado.gravada, protegida)) {
          try {
            await persistencia.gravarRecuperacao(dados);
            this.publicar({ protegida: revisao });
          } catch (erro) {
            // Uma falha no armazenamento privado ainda permite salvar manualmente em outro disco.
            if (modo === 'automatico') throw erro;
            this.falhouNaRevisao = revisao;
            this.modoComFalha = modo;
            this.publicar({ erro: mensagemDeErro(erro) });
          }
        }
        if (modo === 'automatico' && !caminho) return null;
        const gravacao = await persistencia.gravarProjeto({
          ...dados, automatico: modo === 'automatico', selecionarDestino: !caminho || modo === 'como',
          idGuia: projeto.tipo === 'guia' ? identificarGuia(projeto) : undefined,
        });
        // Só esta revisão foi publicada. Uma edição durante a escrita continua pendente.
        if (gravacao) {
          this.falhouNaRevisao = undefined;
          this.modoComFalha = undefined;
          this.publicar({
            projeto: this.estado.revisao === revisao && projeto.revisaoContrato !== revisaoDoContrato
              ? { ...projeto, revisaoContrato: revisaoDoContrato } : this.estado.projeto,
            caminho: gravacao.caminho, gravada: revisao, protegida: 0, recuperado: false,
            erro: undefined, aviso: gravacao.aviso ?? undefined,
          });
        }
        return gravacao;
      } catch (erro) {
        this.falhouNaRevisao = revisao;
        this.modoComFalha = modo;
        this.publicar({ erro: mensagemDeErro(erro) });
        return null;
      } finally {
        this.publicar({ gravando: false });
      }
    });
    const finalizada = tarefa.finally(() => {
      this.gravacoes--;
      this.agendar();
    });
    this.fila = finalizada;
    return finalizada;
  }
}
