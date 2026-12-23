type InicioProps = {
  emDesktop: boolean;
  ocupado: boolean;
  criar: () => void;
  importar: () => void;
  abrir: () => void;
};

export function Inicio({ emDesktop, ocupado, criar, importar, abrir }: InicioProps) {
  return (
    <div className="pagina-inicial">
      <section className="apresentacao" aria-labelledby="titulo-inicial">
        <div className="apresentacao-texto">
          <p className="rotulo">Seu espaço de autoria</p>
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
              <span><strong>Importar guia</strong><small>Abra a fonte editorial ou um pacote oficial.</small></span>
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
      {!emDesktop && <p className="aviso-web">Prévia no navegador. Abra o Studio com <code>pnpm dev</code> para trabalhar com os arquivos locais.</p>}
    </div>
  );
}
