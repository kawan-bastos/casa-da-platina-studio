import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { adicionarCatalogo, adicionarMapa, lerCatalogoImportado, prepararExportacao } from '../editorial/intercambio.ts';
import { pendenciasDeMidia } from '../editorial/biblioteca.ts';
import { versaoStudio } from '../editorial/publicacao.ts';
import marcaCasaDaPlatina from '../recursos/marca-casa-da-platina.png';
import { diagnosticarProjeto } from '../editorial/validacao.ts';
import { abrirProjeto, criarProjeto, identificarGuia, importarGuia, revisaoDoContrato, serializarProjeto, type Projeto } from '../editorial/projeto.ts';
import { mensagemDeErro, SessaoDeProjeto, tituloDoProjeto } from '../editorial/sessao.ts';
import { ehIdentificador } from '../validacao-do-guia-online.ts';
import { emDesktop, exportarDados, fecharStudio, gerenciar, ouvirFechamento, persistencia, selecionarArquivo, selecionarProjeto, type DadosDoInicio, type ProjetoAberto, type Registro } from '../nativo/arquivos.ts';
import { ContextoConfirmacao, Dialogo } from './dialogo.tsx';
import { sugerirId, type Secao } from '../editorial/editores.ts';
import { Editor, Leitura, secoes } from './edicao.tsx';
import { dataLocal, caminhoVisivel, Inicio } from './inicio.tsx';

type SelecaoDeCatalogo = { nome: string; entradas: ReturnType<typeof lerCatalogoImportado>; id: string };
type Mensagem = { erro: boolean; texto: string };
type Transicao = { titulo: string; seguir: (descartar: boolean) => Promise<void> };
type Confirmacao = { titulo: string; texto: string; acao: string; confirmar: () => Promise<void> }
  | { titulo: string; texto: string; acao: string; resolver: (aceita: boolean) => void };

const estadoVazio = () => undefined;
const ouvirVazio = () => () => {};
const inicioVazio: DadosDoInicio = { recentes: [], recuperacoes: [], invalidas: 0 };

function NovoProjeto({ criar, fechar }: { criar: (projeto: Projeto) => void; fechar: () => void }) {
  const [nome, setNome] = useState('');
  const [idManual, setIdManual] = useState<string>();
  const [erro, setErro] = useState('');
  const id = idManual ?? (nome.trim() ? sugerirId(nome) : '');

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
  const [secao, setSecao] = useState<Secao>('geral');
  function navegar(destino: Secao) {
    setSecao(destino);
    window.scrollTo(0, 0);
  }
  const [sessao, setSessao] = useState<SessaoDeProjeto>();
  const sessaoAtual = useRef<SessaoDeProjeto>(undefined);
  const estado = useSyncExternalStore(sessao?.ouvir ?? ouvirVazio, sessao?.ler ?? estadoVazio);
  const projeto = estado?.projeto;
  const [inicio, setInicio] = useState(inicioVazio);
  const [pronto, setPronto] = useState(!emDesktop);
  const [ocupado, setOcupado] = useState(false);
  const [novo, setNovo] = useState(false);
  const [transicao, setTransicao] = useState<Transicao>();
  const transicaoAtual = useRef<Transicao>(undefined);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>();
  function pedirConfirmacao(texto: string) {
    return new Promise<boolean>(resolver => {
      setConfirmacao({ titulo: 'Confirmar ação', texto, acao: 'Confirmar', resolver });
    });
  }

  function cancelarConfirmacao() {
    if (confirmacao && 'resolver' in confirmacao) confirmacao.resolver(false);
    setConfirmacao(undefined);
  }

  function aceitarConfirmacao() {
    if (!confirmacao) return;
    if ('resolver' in confirmacao) {
      setConfirmacao(undefined);
      confirmacao.resolver(true);
    } else {
      void executar(async () => {
        await confirmacao.confirmar();
        setConfirmacao(undefined);
      });
    }
  }
  const [historico, setHistorico] = useState<Registro[]>();
  const [snapshot, setSnapshot] = useState<Registro>();
  const [selecao, setSelecao] = useState<SelecaoDeCatalogo>();
  const [mensagem, setMensagem] = useState<Mensagem>();
  const operacao = useRef(false);
  const fecharDepois = useRef(false);
  const temProjeto = Boolean(projeto);

  useEffect(() => {
    document.getElementById(temProjeto ? 'titulo-projeto' : 'titulo-inicial')?.focus({ preventScroll: true });
  }, [temProjeto]);

  async function atualizarInicio() {
    if (emDesktop) setInicio(await gerenciar('inicio', {}));
  }

  async function executar(tarefa: () => Promise<void>) {
    if (operacao.current) return;
    operacao.current = true;
    setOcupado(true);
    setMensagem(undefined);
    try {
      await tarefa();
    } catch (erro) {
      setMensagem({ erro: true, texto: mensagemDeErro(erro) });
    } finally {
      operacao.current = false;
      setOcupado(false);
      if (fecharDepois.current) {
        fecharDepois.current = false;
        queueMicrotask(pedirFechamentoNativo);
      }
    }
  }

  async function encerrarAtual(descartar: boolean) {
    const atual = sessaoAtual.current;
    if (atual && emDesktop) await gerenciar('encerrar', { sessao: atual.id, descartar });
  }

  function usarSessao(nova?: SessaoDeProjeto) {
    navegar('geral');
    sessaoAtual.current = nova;
    setSessao(nova);
  }

  async function registrarRecente(atual: SessaoDeProjeto, anterior?: string) {
    try {
      await gerenciar('registrarRecente', { sessao: atual.id, titulo: tituloDoProjeto(atual.ler().projeto), anterior });
    } catch (erro) {
      setMensagem({ erro: true, texto: 'O projeto está aberto ou salvo, mas a lista de recentes não foi atualizada. ' + mensagemDeErro(erro) });
    }
  }

  async function adotarProjeto(id: string, aberto: ProjetoAberto, descartar: boolean, recuperado = false, anterior?: string) {
    let dados: Projeto;
    try {
      dados = abrirProjeto(aberto.arquivo.texto);
      await encerrarAtual(descartar);
    } catch (erro) {
      await gerenciar('encerrar', { sessao: id, descartar: false });
      throw erro;
    }
    const nova = new SessaoDeProjeto(id, dados, aberto.caminho, recuperado, persistencia);
    usarSessao(nova);
    if (aberto.caminho) await registrarRecente(nova, anterior);
  }

  function solicitar(acao: Transicao) {
    if (operacao.current || transicaoAtual.current) return;
    const atual = sessaoAtual.current;
    atual?.suspender(true);
    void executar(async () => {
      await atual?.esperarGravacoes();
      if (atual?.semProtecao) {
        transicaoAtual.current = acao;
        setTransicao(acao);
        return;
      }
      try {
        await acao.seguir(false);
      } finally {
        if (sessaoAtual.current === atual) atual?.suspender(false);
      }
    });
  }

  async function salvarSessao(atual: SessaoDeProjeto, modo: 'manual' | 'como') {
    const anterior = atual.ler().caminho;
    const gravacao = await atual.salvar(modo);
    if (gravacao && gravacao.caminho !== anterior) await registrarRecente(atual);
    return gravacao;
  }

  function concluirTransicao(decisao: 'salvar' | 'descartar') {
    if (!transicao) return;
    const atual = sessaoAtual.current;
    void executar(async () => {
      if (decisao === 'salvar' && (!atual || !await salvarSessao(atual, 'manual') || atual.semProtecao)) return;
      await transicao.seguir(decisao === 'descartar');
      transicaoAtual.current = undefined;
      setTransicao(undefined);
      if (sessaoAtual.current === atual) atual?.suspender(false);
    });
  }

  function cancelarTransicao() {
    if (operacao.current) return;
    transicaoAtual.current = undefined;
    setTransicao(undefined);
    sessaoAtual.current?.suspender(false);
  }

  function fecharProjeto() {
    if (!sessaoAtual.current) return;
    solicitar({ titulo: 'Fechar projeto?', seguir: async (descartar) => {
      await encerrarAtual(descartar);
      usarSessao();
      await atualizarInicio();
    } });
  }

  function pedirFechamentoNativo() {
    if (operacao.current) {
      fecharDepois.current = true;
      if (confirmacao && 'resolver' in confirmacao) cancelarConfirmacao();
      return;
    }
    if (transicaoAtual.current) return;
    setNovo(false);
    setSelecao(undefined);
    setHistorico(undefined);
    setSnapshot(undefined);
    cancelarConfirmacao();
    solicitar({ titulo: 'Fechar o Studio?', seguir: async (descartar) => {
      await encerrarAtual(descartar);
      await fecharStudio();
    } });
  }

  const quandoFechar = useEffectEvent(pedirFechamentoNativo);
  useEffect(() => {
    if (!emDesktop) return;
    let vigente = true;
    const inscricao = ouvirFechamento(() => { if (vigente) quandoFechar(); });
    void inscricao.then(async () => {
      if (!vigente) return;
      const dados = await gerenciar('inicio', {});
      if (vigente) {
        setInicio(dados);
        setPronto(true);
      }
    }).catch((erro) => { if (vigente) setMensagem({ erro: true, texto: mensagemDeErro(erro) }); });
    return () => {
      vigente = false;
      void inscricao.then((remover) => remover()).catch(() => {});
    };
  }, []);

  function novoRascunho(criado: Projeto) {
    setNovo(false);
    solicitar({ titulo: 'Criar outro projeto?', seguir: async (descartar) => {
      await encerrarAtual(descartar);
      usarSessao(new SessaoDeProjeto(crypto.randomUUID(), criado, null, false, emDesktop ? persistencia : undefined));
    } });
  }

  function importar() {
    solicitar({ titulo: 'Importar outro guia?', seguir: async (descartar) => {
      const arquivo = await selecionarArquivo();
      if (!arquivo) return;
      const dados = importarGuia(arquivo.texto, arquivo.nome);
      await encerrarAtual(descartar);
      usarSessao(new SessaoDeProjeto(crypto.randomUUID(), dados, null, false, persistencia));
    } });
  }

  function abrir(caminho?: string, localizar = false) {
    solicitar({ titulo: 'Abrir outro projeto?', seguir: async (descartar) => {
      const id = crypto.randomUUID();
      const aberto = caminho && !localizar ? await gerenciar('abrirRecente', { sessao: id, caminho }) : await selecionarProjeto(id);
      if (aberto) await adotarProjeto(id, aberto, descartar, false, localizar ? caminho : undefined);
    } });
  }

  function abrirRecuperacao(item: Registro, original: boolean) {
    void executar(async () => {
      const id = original ? crypto.randomUUID() : item.id;
      const aberto = original
        ? await gerenciar('abrirOriginal', { sessao: id, recuperacao: item.id })
        : await gerenciar('recuperar', { sessao: id });
      await adotarProjeto(id, aberto, false, !original);
    });
  }

  function removerRecente(caminho?: string) {
    const remover = async () => {
      await gerenciar('removerRecente', { caminho });
      await atualizarInicio();
    };
    if (caminho) void executar(remover);
    else setConfirmacao({ titulo: 'Limpar projetos recentes?', texto: 'Os arquivos dos projetos continuarão no disco.', acao: 'Limpar lista', confirmar: remover });
  }

  function descartarRecuperacao(item: Registro) {
    setConfirmacao({ titulo: 'Descartar recuperação?', texto: 'A cópia recuperável de “' + item.titulo + '” será excluída.', acao: 'Descartar recuperação', confirmar: async () => {
      await gerenciar('encerrar', { sessao: item.id, descartar: true });
      await atualizarInicio();
    } });
  }

  function importarCatalogo() {
    if (projeto?.tipo !== 'guia') return;
    void executar(async () => {
      const arquivo = await selecionarArquivo();
      if (!arquivo) return;
      const idOficial = ehIdentificador(projeto.rascunho.guia.id) ? projeto.rascunho.guia.id : undefined;
      const entradas = lerCatalogoImportado(arquivo.texto).filter(({ id }) => !idOficial || idOficial === id);
      if (!entradas.length) throw new Error('O catálogo não contém a entrada de ' + idOficial + '.');
      const id = entradas.find((entrada) => entrada.id === identificarGuia(projeto))?.id ?? (entradas.length === 1 ? entradas[0].id : '');
      setSelecao({ nome: arquivo.nome, entradas, id });
    });
  }

  function importarMapa() {
    if (!sessao || projeto?.tipo !== 'guia') return;
    void executar(async () => {
      const arquivo = await selecionarArquivo();
      if (arquivo) sessao.alterar(adicionarMapa(projeto, arquivo.texto, arquivo.nome));
    });
  }

  function confirmarCatalogo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!sessao || projeto?.tipo !== 'guia' || !selecao) return;
    const entrada = selecao.entradas.find(({ id }) => id === selecao.id);
    if (!entrada) return;
    try {
      sessao.alterar(adicionarCatalogo(projeto, entrada, selecao.nome));
      setMensagem(undefined);
    } catch (erro) {
      setMensagem({ erro: true, texto: mensagemDeErro(erro) });
    }
    setSelecao(undefined);
  }

  function salvar(como: boolean) {
    if (emDesktop && sessao) void executar(async () => { await salvarSessao(sessao, como ? 'como' : 'manual'); });
  }

  async function exportar() {
    if (!projeto) return;
    if (projeto.tipo === 'guia') {
      const resultado = diagnosticarProjeto(projeto);
      const pendencias = pendenciasDeMidia(projeto, resultado.midias.usadas);
      const erros = resultado.diagnosticos.filter(d => d.nivel === 'Erro').length;
      if (erros) pendencias.unshift('Há ' + erros + ' impedimentos à publicação. Confira a seção Validação.');
      pendencias.push('As cópias de rascunho contêm apenas JSONs. Para incluir a biblioteca, salve o projeto.');
      if (!await pedirConfirmacao(pendencias.join('\n') + '\n\nExportar cópias de rascunho?')) return;
    }
    void executar(async () => {
      const caminho = await exportarDados(prepararExportacao(projeto));
      if (caminho) setMensagem({ erro: false, texto: 'Arquivos exportados para ' + caminho });
    });
  }

  function verHistorico() {
    if (!sessao) return;
    void executar(async () => { setHistorico(await gerenciar('historico', { sessao: sessao.id })); });
  }

  function restaurar() {
    if (!sessao || !snapshot) return;
    void executar(async () => {
      sessao.suspender(true);
      try {
        await sessao.esperarGravacoes();
        const atual = sessao.ler().projeto;
        const texto = await gerenciar('restaurar', { sessao: sessao.id, snapshot: snapshot.id, titulo: tituloDoProjeto(atual), atual: serializarProjeto(atual) });
        sessao.alterar(abrirProjeto(texto));
        setHistorico(undefined);
        setSnapshot(undefined);
        await sessao.salvar('automatico');
      } finally {
        sessao.suspender(false);
      }
    });
  }

  const usarAtalho = useEffectEvent((evento: KeyboardEvent) => {
    if (!evento.ctrlKey || evento.altKey || evento.metaKey || evento.isComposing) return;
    const tecla = evento.key.toLowerCase();
    if (sessao && (tecla === 'z' || tecla === 'y')) {
      if (document.querySelector('dialog[open]') || operacao.current) return;
      evento.preventDefault();
      if (tecla === 'y' || evento.shiftKey) sessao.refazer();
      else sessao.desfazer();
      return;
    }
    if (!emDesktop || !['n', 'o', 's', 'w'].includes(tecla) || (evento.shiftKey && tecla !== 's')) return;
    evento.preventDefault();
    if (!pronto || evento.repeat || operacao.current || document.querySelector('dialog[open]')) return;
    if (tecla === 'n') setNovo(true);
    if (tecla === 'o') abrir();
    if (tecla === 's') salvar(evento.shiftKey);
    if (tecla === 'w') fecharProjeto();
  });
  useEffect(() => {
    const teclado = (evento: KeyboardEvent) => usarAtalho(evento);
    window.addEventListener('keydown', teclado);
    return () => window.removeEventListener('keydown', teclado);
  }, []);

  let status = pronto ? 'Projetos locais' : 'Carregando projetos locais…';
  if (estado) {
    if (estado.gravando) status = 'Salvando…';
    else if (estado.erro) status = estado.protegida > estado.gravada && estado.protegida === estado.revisao
      ? 'Falha ao salvar o arquivo · cópia de recuperação disponível' : 'Falha no salvamento';
    else if (sessao?.semProtecao) status = 'Alterações pendentes';
    else if (!estado.caminho) status = 'Cópia de recuperação gravada';
    else if (estado.revisao > estado.gravada) status = 'Cópia de recuperação gravada · salvamento pendente';
    else status = estado.gravada ? 'Projeto salvo' : 'Sem alterações';
  }
  const erroVisivel = estado?.erro || estado?.aviso;
  const temDialogo = Boolean(transicao || novo || historico || confirmacao || selecao);

  return (
    <ContextoConfirmacao.Provider value={pedirConfirmacao}>
    <div className="studio">
      <header className="barra-topo">
        <div className="marca">
          <img src={marcaCasaDaPlatina} alt="" width={32} height={32} />
          <b>Casa da Platina <span>Studio</span></b>
        </div>
        {projeto && <div className="localizacao-projeto" title={estado.caminho ? caminhoVisivel(estado.caminho) : undefined}><span aria-hidden="true">/</span> {tituloDoProjeto(projeto)}</div>}
        {projeto && <div className="acoes-topo">
          {projeto.tipo === 'guia' && <div className="acoes-lista">
            <button className="botao" disabled={ocupado || !sessao?.podeDesfazer} onClick={() => sessao?.desfazer()} title="Ctrl + Z">Desfazer</button>
            <button className="botao" disabled={ocupado || !sessao?.podeRefazer} onClick={() => sessao?.refazer()} title="Ctrl + Y">Refazer</button>
          </div>}
          <button className="botao" type="button" disabled={ocupado || !emDesktop} onClick={exportar}>{projeto.tipo === 'leitura' ? 'Exportar original' : 'Exportar cópias'}</button>
          <button className="botao" type="button" disabled={ocupado || !emDesktop} onClick={() => salvar(true)} title="Ctrl + Shift + S">Salvar como</button>
          <button className="botao principal" type="button" disabled={ocupado || !emDesktop} onClick={() => salvar(false)} title="Ctrl + S">Salvar projeto</button>
        </div>}
      </header>

      <div className="corpo-studio">
        <aside className="barra-lateral">
          <nav aria-label="Área de trabalho">
            <button type="button" className="item-navegacao" aria-current={projeto ? undefined : 'page'} disabled={ocupado} onClick={fecharProjeto}>Início</button>
            {projeto && <div className="navegacao-projeto">
              <p className="rotulo">Projeto aberto</p>
              <a href="#titulo-projeto" className="item-navegacao" title={tituloDoProjeto(projeto)}>{tituloDoProjeto(projeto)}</a>
              <div className="secoes-navegacao">
                {projeto.tipo === 'guia' && (Object.keys(secoes) as Secao[]).map(chave =>
                  <button key={chave} type="button" className="item-navegacao" aria-current={chave === secao ? 'page' : undefined}
                    disabled={ocupado} onClick={() => navegar(chave)}>{secoes[chave]}</button> )}
                {estado.caminho && <button type="button" className="item-navegacao" onClick={verHistorico} disabled={ocupado}>Histórico local</button>}
                <button type="button" className="item-navegacao" onClick={fecharProjeto} disabled={ocupado} title="Ctrl + W">Fechar projeto</button>
              </div>
            </div>}
          </nav>
        </aside>

        <main className="area-principal" id="area-principal">
          {!projeto ? <Inicio emDesktop={emDesktop} ocupado={ocupado || !pronto} dados={inicio} criar={() => setNovo(true)} importar={importar} abrir={() => abrir()}
            abrirRecente={abrir} removerRecente={removerRecente} abrirRecuperacao={abrirRecuperacao} descartarRecuperacao={descartarRecuperacao} /> : (
            <div className="pagina-projeto">
              <header className="cabecalho-projeto">
                <p className="rotulo">{estado.recuperado ? 'Projeto recuperado' : projeto.tipo === 'guia' ? 'Ficha oficial genérica' : 'Somente leitura'}</p>
                <h1 id="titulo-projeto" tabIndex={-1}>{tituloDoProjeto(projeto)}</h1>
                {estado.recuperado && <p>Use Salvar projeto para escolher o destino desta cópia recuperada.</p>}
                {projeto.revisaoContrato !== revisaoDoContrato && <p>Projeto salvo com outra revisão do contrato. A validação usa a revisão instalada no Studio.</p>}
              </header>
              {erroVisivel && <div className="aviso-gravacao">
                <p className="texto-erro" role="alert">{erroVisivel}</p>
                {estado.erro && <button className="botao" type="button" disabled={estado.gravando || ocupado}
                  onClick={() => {
                    if (sessao?.modoComFalha === 'automatico') void sessao.salvar('automatico');
                    else salvar(sessao?.modoComFalha === 'como');
                  }}>Tentar novamente</button>}
              </div>}
              {projeto.tipo === 'guia' ? <Editor key={sessao?.id} secao={secao} navegar={navegar} projeto={projeto} ocupado={ocupado} podeImportar={emDesktop}
                executar={tarefa => executar(async () => {
                  const novo = await tarefa();
                  if (novo && sessao?.ler().projeto === projeto) sessao.alterar(novo);
                })} alterar={(alterado) => {
                if (!operacao.current) sessao?.alterar(alterado);
              }} importarCatalogo={importarCatalogo} importarMapa={importarMapa} /> : <Leitura projeto={projeto} />}
            </div>
          )}
        </main>
      </div>

      {mensagem && !temDialogo && <div className={'notificacao ' + (mensagem.erro ? 'notificacao-erro' : '')} role={mensagem.erro ? 'alert' : 'status'}>
        <span>{mensagem.texto}</span><button type="button" className="botao" onClick={() => setMensagem(undefined)}>Dispensar</button>
      </div>}
      <footer className="barra-status">
        <span role="status">{status}{projeto?.tipo === 'leitura' && ' · Somente leitura'}</span>
        <span>Studio {versaoStudio}</span>
      </footer>

      {novo && <NovoProjeto criar={novoRascunho} fechar={() => setNovo(false)} />}
      {transicao && <Dialogo titulo={transicao.titulo} fechar={cancelarTransicao}>
        <p>{sessao?.semProtecao ? 'Há alterações que ainda não têm uma cópia gravada.' : 'A cópia de recuperação está gravada. Escolha como prosseguir.'}</p>
        {(mensagem?.erro || estado?.erro) && <p className="texto-erro" role="alert">{mensagem?.texto ?? estado?.erro}</p>}
        <div className="acoes-dialogo">
          <button type="button" className="botao" onClick={cancelarTransicao} disabled={ocupado} autoFocus>Cancelar</button>
          <button type="button" className="botao" onClick={() => concluirTransicao('descartar')} disabled={ocupado}>Descartar alterações</button>
          <button type="button" className="botao principal" onClick={() => concluirTransicao('salvar')} disabled={ocupado || !emDesktop}>Salvar</button>
        </div>
      </Dialogo>}
      {confirmacao && <Dialogo titulo={confirmacao.titulo} fechar={cancelarConfirmacao}>
        <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{confirmacao.texto}</p>
        {mensagem?.erro && <p className="texto-erro" role="alert">{mensagem.texto}</p>}
        <div className="acoes-dialogo">
          <button type="button" className="botao" onClick={cancelarConfirmacao} disabled={ocupado && !('resolver' in confirmacao)} autoFocus>Cancelar</button>
          <button type="button" className="botao principal" disabled={ocupado && !('resolver' in confirmacao)} onClick={aceitarConfirmacao}>{confirmacao.acao}</button>
        </div>
      </Dialogo>}
      {historico && <Dialogo titulo={snapshot ? 'Restaurar esta versão?' : 'Histórico local'} fechar={() => {
        if (operacao.current) return;
        if (snapshot) setSnapshot(undefined);
        else setHistorico(undefined);
      }}>
        {snapshot ? <p>O Studio vai restaurar a versão de {dataLocal(snapshot.data)} e guardar uma cópia do estado atual.</p> :
          historico.length ? <ul className="lista-historico">{historico.map((item) => <li key={item.id}>
            <time dateTime={new Date(item.data).toISOString()}>{dataLocal(item.data)}</time>
            <button type="button" className="botao" onClick={() => setSnapshot(item)}>Restaurar</button>
          </li>)}</ul> : <p>O histórico receberá versões anteriores à medida que você salvar alterações neste arquivo.</p>}
        {mensagem?.erro && <p className="texto-erro" role="alert">{mensagem.texto}</p>}
        <div className="acoes-dialogo">
          <button type="button" className="botao" disabled={ocupado} onClick={() => snapshot ? setSnapshot(undefined) : setHistorico(undefined)}>{snapshot ? 'Cancelar' : 'Fechar'}</button>
          {snapshot && <button type="button" className="botao principal" onClick={restaurar} disabled={ocupado}>Restaurar versão</button>}
        </div>
      </Dialogo>}
      {selecao && <Dialogo titulo="Adicionar entrada do catálogo" fechar={() => setSelecao(undefined)}>
        <form onSubmit={confirmarCatalogo} className="formulario-dialogo">
          <p className="dica">Arquivo: {selecao.nome}</p>
          <label>Jogo<select value={selecao.id} onChange={(evento) => setSelecao({ ...selecao, id: evento.currentTarget.value })} required autoFocus>
            <option value="" disabled>Selecione uma entrada</option>
            {selecao.entradas.map(({ id, titulo }) => <option key={id} value={id}>{typeof titulo === 'string' && titulo ? titulo + ' (' + id + ')' : id}</option>)}
          </select></label>
          <div className="acoes-dialogo"><button type="button" className="botao" onClick={() => setSelecao(undefined)}>Cancelar</button><button className="botao principal">Adicionar entrada</button></div>
        </form>
      </Dialogo>}
    </div>
    </ContextoConfirmacao.Provider>
  );
}
