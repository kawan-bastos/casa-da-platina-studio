import { useEffect, useRef, useState, type FormEvent } from 'react';
import { adicionarCatalogo, adicionarMapa, lerCatalogoImportado, prepararExportacao } from '../editorial/intercambio.ts';
import { abrirProjeto, criarProjeto, identificarGuia, importarGuia, revisaoDoContrato, serializarProjeto, type Projeto } from '../editorial/projeto.ts';
import { ehIdentificador } from '../validacao-do-guia-online.ts';
import { emDesktop, exportarDados, marcarPendente, salvarProjeto, selecionarArquivo } from '../nativo/arquivos.ts';
import { Dialogo } from './dialogo.tsx';
import { Editor, Leitura, tituloDoProjeto } from './edicao.tsx';
import { Inicio } from './inicio.tsx';

type SelecaoDeCatalogo = { nome: string; entradas: ReturnType<typeof lerCatalogoImportado>; id: string };
type Mensagem = { erro: boolean; texto: string };
const mensagemDeErro = (erro: unknown) => erro instanceof Error ? erro.message : typeof erro === 'string' ? erro : 'A operação não pôde ser concluída.';

function NovoProjeto({ criar, fechar }: { criar: (projeto: Projeto) => void; fechar: () => void }) {
  const [nome, setNome] = useState('');
  const [idManual, setIdManual] = useState<string>();
  const [erro, setErro] = useState('');
  const id = idManual ?? nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 100).replace(/^-|-$/g, '');

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    try { criar(criarProjeto(id, nome)); }
    catch (falha) { setErro(mensagemDeErro(falha)); }
  }

  return (
    <Dialogo titulo="Criar novo guia" fechar={fechar}>
      <form onSubmit={enviar} className="formulario-dialogo">
        <label>Nome do jogo<input value={nome} onChange={(evento) => setNome(evento.currentTarget.value)} required autoFocus /></label>
        <label>Identificador<input value={id} onChange={(evento) => setIdManual(evento.currentTarget.value)} required maxLength={100} aria-describedby="dica-id" /></label>
        <p id="dica-id" className="dica">O identificador vincula o guia ao catálogo e ao progresso publicado.</p>
        {erro && <p role="alert" className="texto-erro">{erro}</p>}
        <div className="acoes-dialogo"><button type="button" className="botao" onClick={fechar}>Cancelar</button><button className="botao principal">Criar projeto</button></div>
      </form>
    </Dialogo>
  );
}

export function App() {
  const [projeto, setProjeto] = useState<Projeto>();
  const [pendente, setPendente] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [novo, setNovo] = useState(false);
  const [sair, setSair] = useState(false);
  const [selecao, setSelecao] = useState<SelecaoDeCatalogo>();
  const [mensagem, setMensagem] = useState<Mensagem>();
  const operacao = useRef(false);
  const temProjeto = Boolean(projeto);

  useEffect(() => {
    document.getElementById(temProjeto ? 'titulo-projeto' : 'titulo-inicial')?.focus({ preventScroll: true });
  }, [temProjeto]);

  useEffect(() => {
    if (emDesktop) {
      void marcarPendente(pendente).catch((erro) => setMensagem({ erro: true, texto: mensagemDeErro(erro) }));
    }
  }, [pendente]);

  async function executar(tarefa: () => Promise<void>) {
    if (!emDesktop || operacao.current) return;
    operacao.current = true;
    setOcupado(true);
    setMensagem(undefined);
    try { await tarefa(); }
    catch (erro) { setMensagem({ erro: true, texto: mensagemDeErro(erro) }); }
    finally {
      operacao.current = false;
      setOcupado(false);
    }
  }

  function usarProjeto(novoProjeto: Projeto, alterado: boolean) {
    setProjeto(novoProjeto);
    setPendente(alterado);
    setNovo(false);
  }

  function voltar() {
    setProjeto(undefined);
    setPendente(false);
    setMensagem(undefined);
    setSair(false);
  }

  function abrirArquivo(arquivoDeProjeto: boolean) {
    void executar(async () => {
      const arquivo = await selecionarArquivo(arquivoDeProjeto);
      if (!arquivo) return;
      usarProjeto(arquivoDeProjeto ? abrirProjeto(arquivo.texto) : importarGuia(arquivo.texto, arquivo.nome), !arquivoDeProjeto);
    });
  }

  function importarCatalogo() {
    if (projeto?.tipo !== 'guia') return;
    void executar(async () => {
      const arquivo = await selecionarArquivo();
      if (!arquivo) return;
      const idOficial = ehIdentificador(projeto.rascunho.guia.id) ? projeto.rascunho.guia.id : undefined;
      const entradas = lerCatalogoImportado(arquivo.texto).filter(({ id }) => !idOficial || idOficial === id);
      if (!entradas.length) throw new Error(`O catálogo não contém a entrada de ${idOficial}.`);
      const id = entradas.find((entrada) => entrada.id === identificarGuia(projeto))?.id ?? (entradas.length === 1 ? entradas[0].id : '');
      setSelecao({ nome: arquivo.nome, entradas, id });
    });
  }

  function importarMapa() {
    if (projeto?.tipo !== 'guia') return;
    void executar(async () => {
      const arquivo = await selecionarArquivo();
      if (arquivo) usarProjeto(adicionarMapa(projeto, arquivo.texto, arquivo.nome), true);
    });
  }

  function confirmarCatalogo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (projeto?.tipo !== 'guia' || !selecao) return;
    const entrada = selecao.entradas.find(({ id }) => id === selecao.id);
    if (!entrada) return;
    try {
      usarProjeto(adicionarCatalogo(projeto, entrada, selecao.nome), true);
      setMensagem(undefined);
    } catch (erro) {
      setMensagem({ erro: true, texto: mensagemDeErro(erro) });
    }
    setSelecao(undefined);
  }

  function salvar() {
    if (!projeto) return;
    void executar(async () => {
      const caminho = await salvarProjeto(serializarProjeto(projeto), projeto.tipo === 'guia' ? identificarGuia(projeto) : undefined);
      if (!caminho) return;
      setProjeto({ ...projeto, revisaoContrato: revisaoDoContrato });
      setPendente(false);
      setMensagem({ erro: false, texto: `Projeto salvo em ${caminho}` });
    });
  }

  function exportar() {
    if (!projeto) return;
    void executar(async () => {
      const caminho = await exportarDados(prepararExportacao(projeto));
      if (caminho) setMensagem({ erro: false, texto: `Arquivos exportados para ${caminho}` });
    });
  }

  return (
    <div className="studio">
      <header className="barra-topo">
        <div className="marca"><span className="simbolo-marca" aria-hidden="true" /><b>Casa da Platina <span>Studio</span></b></div>
        {projeto && <div className="localizacao-projeto"><span aria-hidden="true">/</span> {tituloDoProjeto(projeto)}</div>}
        {projeto && <div className="acoes-topo">
          <button className="botao" type="button" disabled={ocupado || !emDesktop} onClick={exportar}>{projeto.tipo === 'leitura' ? 'Exportar original' : 'Exportar arquivos'}</button>
          <button className="botao principal" type="button" disabled={ocupado || !emDesktop} onClick={salvar}>Salvar projeto</button>
        </div>}
      </header>

      <div className="corpo-studio">
        <aside className="barra-lateral">
          <nav aria-label="Área de trabalho">
            <button type="button" className="item-navegacao" aria-current={projeto ? undefined : 'page'} disabled={ocupado}
              onClick={() => projeto && (pendente ? setSair(true) : voltar())}>Início</button>
            {projeto && <div className="navegacao-projeto">
              <p className="rotulo">Projeto aberto</p>
              <a href="#titulo-projeto" className="item-navegacao" aria-current="page" title={tituloDoProjeto(projeto)}>{tituloDoProjeto(projeto)}</a>
              {projeto.tipo === 'guia' && <div className="secoes-navegacao">
                <a href="#dados-do-guia">Informações gerais</a><a href="#arquivos">Arquivos do guia</a><a href="#validacao">Validação</a>
              </div>}
            </div>}
          </nav>
        </aside>

        <main className="area-principal" id="area-principal">
          {!projeto ? <Inicio emDesktop={emDesktop} ocupado={ocupado} criar={() => setNovo(true)} importar={() => abrirArquivo(false)} abrir={() => abrirArquivo(true)} /> : (
            <div className="pagina-projeto">
              <header className="cabecalho-projeto">
                <p className="rotulo">{projeto.tipo === 'guia' ? 'Ficha oficial genérica' : 'Arquivo preservado'}</p>
                <h1 id="titulo-projeto" tabIndex={-1}>{tituloDoProjeto(projeto)}</h1>
                {projeto.revisaoContrato !== revisaoDoContrato && <p>Projeto salvo com outra revisão do contrato. A validação usa a revisão instalada no Studio.</p>}
              </header>
              {projeto.tipo === 'guia' ? <Editor projeto={projeto} ocupado={ocupado} podeImportar={emDesktop} alterar={(alterado) => {
                setProjeto(alterado);
                setPendente(true);
              }} importarCatalogo={importarCatalogo} importarMapa={importarMapa} /> : <Leitura projeto={projeto} />}
            </div>
          )}
        </main>
      </div>

      {mensagem && <div className={`notificacao ${mensagem.erro ? 'notificacao-erro' : ''}`} role={mensagem.erro ? 'alert' : 'status'}>
        <span>{mensagem.texto}</span><button type="button" className="botao" onClick={() => setMensagem(undefined)}>Dispensar</button>
      </div>}
      <footer className="barra-status">
        <span>{ocupado ? 'Operação de arquivo em andamento' : projeto ? pendente ? 'Alterações não salvas' : 'Projeto salvo' : 'Projetos locais'}</span>
        <span>Studio 0.1.0</span>
      </footer>

      {novo && <NovoProjeto criar={(criado) => usarProjeto(criado, true)} fechar={() => setNovo(false)} />}
      {sair && <Dialogo titulo="Fechar projeto?" fechar={() => setSair(false)}>
        <p>Há alterações neste projeto que ainda precisam ser salvas.</p>
        <div className="acoes-dialogo"><button type="button" className="botao" onClick={voltar}>Fechar sem salvar</button><button type="button" className="botao principal" onClick={() => setSair(false)} autoFocus>Continuar no projeto</button></div>
      </Dialogo>}
      {selecao && <Dialogo titulo="Adicionar entrada do catálogo" fechar={() => setSelecao(undefined)}>
        <form onSubmit={confirmarCatalogo} className="formulario-dialogo">
          <p className="dica">Arquivo: {selecao.nome}</p>
          <label>Jogo<select value={selecao.id} onChange={(evento) => setSelecao({ ...selecao, id: evento.currentTarget.value })} required autoFocus>
            <option value="" disabled>Selecione uma entrada</option>
            {selecao.entradas.map(({ id, titulo }) => <option key={id} value={id}>{typeof titulo === 'string' && titulo ? `${titulo} (${id})` : id}</option>)}
          </select></label>
          <div className="acoes-dialogo"><button type="button" className="botao" onClick={() => setSelecao(undefined)}>Cancelar</button><button className="botao principal">Adicionar entrada</button></div>
        </form>
      </Dialogo>}
    </div>
  );
}
