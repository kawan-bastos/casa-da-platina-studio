import type { DadosDoInicio, Registro } from '../nativo/arquivos.ts';

type InicioProps = {
  emDesktop: boolean;
  ocupado: boolean;
  criar: () => void;
  importar: () => void;
  abrir: () => void;
  dados: DadosDoInicio;
  abrirRecente: (caminho: string, localizar?: boolean) => void;
  removerRecente: (caminho?: string) => void;
  abrirRecuperacao: (item: Registro, original: boolean) => void;
  descartarRecuperacao: (item: Registro) => void;
};

const formatoDeData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
export const dataLocal = (data: number) => formatoDeData.format(data);
export const caminhoVisivel = (caminho: string) => caminho.startsWith('\\\\?\\') ? caminho.slice(4) : caminho;

export function Inicio({ emDesktop, ocupado, criar, importar, abrir, dados, abrirRecente, removerRecente, abrirRecuperacao, descartarRecuperacao }: InicioProps) {
  return (
    <div className="pagina-inicial">
      <section className="apresentacao" aria-labelledby="titulo-inicial">
        <div className="apresentacao-texto">
          <h1 id="titulo-inicial" tabIndex={-1}>Oficina de guias</h1>
          <p>Prepare fichas oficiais para a Casa da Platina. Seus projetos e arquivos ficam no seu computador.</p>
        </div>
        <div className="ilustracao" aria-hidden="true">
          <div className="folha folha-de-fundo" />
          <div className="folha folha-de-frente">
            <i className="folha-marca" /><i className="folha-linha longa" /><i className="folha-linha curta" />
            <i className="folha-separador" /><i className="folha-item" /><i className="folha-item" /><i className="folha-item" />
          </div>
        </div>
      </section>

      {dados.recuperacoes.length > 0 && <section className="projetos-locais" aria-labelledby="titulo-recuperacao">
        <h2 id="titulo-recuperacao">Rascunhos recuperáveis</h2>
        <ul className="lista-projetos">
          {dados.recuperacoes.map((item) => <li key={item.id}>
            <div className="dados-projeto">
              <strong>{item.titulo}</strong>
              <small>{dataLocal(item.data)} · {item.caminho ? caminhoVisivel(item.caminho) : 'Rascunho sem arquivo de projeto'}</small>
            </div>
            <div className="acoes-lista">
              <button className="botao principal" type="button" disabled={ocupado} onClick={() => abrirRecuperacao(item, false)}>Recuperar projeto</button>
              {item.caminho && <button className="botao" type="button" disabled={ocupado} onClick={() => abrirRecuperacao(item, true)}>Abrir última versão salva</button>}
              <button className="botao" type="button" disabled={ocupado} onClick={() => descartarRecuperacao(item)}>Descartar</button>
            </div>
          </li>)}
        </ul>
      </section>}
      {dados.invalidas > 0 && <p className="aviso-web" role="status">Cópias de recuperação ilegíveis foram ignoradas ({dados.invalidas}).</p>}

      <div className="inicio-opcoes">
        <section aria-labelledby="comece">
          <h2 id="comece">Comece um projeto</h2>
          <div className="acoes-iniciais">
            <button type="button" className="acao-inicial acao-destaque" onClick={criar} disabled={ocupado}>
              <span className="icone-acao icone-novo" aria-hidden="true" />
              <span><strong>Criar novo guia</strong><small>Inicie um rascunho com o nome e o ID do jogo.</small></span>
              <span className="seta" aria-hidden="true">→</span>
            </button>
            <button type="button" className="acao-inicial" onClick={importar} disabled={ocupado || !emDesktop}>
              <span className="icone-acao icone-importar" aria-hidden="true">↓</span>
              <span><strong>Importar guia</strong><small>Crie um projeto a partir de um guia JSON existente.</small></span>
              <span className="seta" aria-hidden="true">→</span>
            </button>
            <button type="button" className="acao-inicial" onClick={abrir} disabled={ocupado || !emDesktop}>
              <span className="icone-acao icone-pasta" aria-hidden="true" />
              <span><strong>Abrir projeto</strong><small>Continue de um arquivo .platina-studio salvo.</small></span>
              <span className="seta" aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <aside className="inicio-contexto" aria-labelledby="importacao">
          <h2 id="importacao">Arquivos para importar</h2>
          <dl>
            <dt>Guia · JSON</dt>
            <dd>Ficha genérica do repositório ou pacote do GitHub Pages.</dd>
            <dt>Catálogo · JSON</dt>
            <dd>Adicione a entrada do jogo ou selecione o jogo em um catálogo completo.</dd>
            <dt>Mapa · JSON</dt>
            <dd>Adicione o mapa correspondente quando estiver disponível.</dd>
          </dl>
        </aside>
      </div>
      {emDesktop && <section className="projetos-locais" aria-labelledby="titulo-recentes">
        <div className="cabecalho-lista">
          <h2 id="titulo-recentes">Projetos recentes</h2>
          {dados.recentes.length > 0 && <button className="botao" type="button" disabled={ocupado} onClick={() => removerRecente()}>Limpar lista</button>}
        </div>
        {dados.recentes.length ? <ul className="lista-projetos">
          {dados.recentes.map((item) => <li key={item.caminho}>
            <div className="dados-projeto">
              <strong>{item.titulo}</strong>
              <small>{dataLocal(item.data)} · {caminhoVisivel(item.caminho)}</small>
              {!item.disponivel && <small className="arquivo-indisponivel">Arquivo indisponível</small>}
            </div>
            <div className="acoes-lista">
              {item.disponivel && <button className="botao" type="button" disabled={ocupado} onClick={() => abrirRecente(item.caminho)}>Abrir</button>}
              <button className="botao" type="button" disabled={ocupado} onClick={() => abrirRecente(item.caminho, true)}>Localizar arquivo</button>
              <button className="botao" type="button" disabled={ocupado} onClick={() => removerRecente(item.caminho)}>Remover</button>
            </div>
          </li>)}
        </ul> : <p className="dica">Os projetos abertos ou salvos neste computador aparecerão aqui.</p>}
      </section>}
      {!emDesktop && <p className="aviso-web">Prévia no navegador. Abra o Studio com <code>pnpm dev</code> para trabalhar com os arquivos locais.</p>}
    </div>
  );
}
