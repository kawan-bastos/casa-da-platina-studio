# Casa da Platina Studio

Ferramenta desktop para criar, revisar e exportar guias de platina para a [Casa da Platina](https://github.com/kawan-bastos/casa-da-platina). O Studio é independente, gratuito, offline e licenciado sob a [GNU GPLv3](LICENSE).

## Versão 0.15.0-beta.1 · Beta interna

Em **Informações gerais**, use **Importar informações** para revisar o catálogo, a ficha, a preparação, as imagens, a galeria, as fontes e os créditos. Abra um JSON ou cole o conteúdo. Selecione os campos e confirme o conjunto em uma ação de histórico. **Exportar informações** salva ou copia a seleção. Em **Antes de começar**, use **Importar preparação**.

Consulte o [manual](docs/importacao-de-informacoes.md), o [schema](docs/contratos/informacoes-importacao.schema.json), os exemplos [completo](docs/exemplos/informacoes-importacao.json) e [parcial](docs/exemplos/informacoes-importacao-parcial.json) e as [instruções para Casa da Platina — Informações Gerais](docs/producao-de-informacoes-com-ia.md).

Em **Mapas**, use **Importar marcadores** para revisar um JSON por arquivo ou colagem. Confira as imagens, as associações e os vínculos. **Marcadores pendentes** reúne objetivos sem coordenadas, propostas e referências a resolver. Selecione um objetivo, clique na imagem e confirme. **Exportar marcadores** salva ou copia a seleção editorial por região, camada e estado.

Consulte o [manual de intercâmbio](docs/importacao-de-marcadores.md), o [schema](docs/contratos/marcadores-importacao.schema.json), os [exemplos](docs/exemplos/marcadores-importacao.json), o [posicionamento assistido](docs/posicionamento-assistido.md) e as [instruções para Casa da Platina — Mapas](docs/producao-de-mapas-com-ia.md).

Em **Checklist**, importe um JSON por arquivo ou colagem. Revise listas, itens, edições, ordem, fontes e vínculos antes de confirmar. Uma ação de desfazer recupera o projeto anterior. Marque listas ou itens para exportar a seleção ou altere a indicação de colecionáveis em várias listas. **Exportar checklist** salva ou copia o JSON por escopo, edição e expansão.

Consulte o [manual de checklists](docs/importacao-de-checklists.md), o [schema](docs/contratos/checklists-importacao.schema.json), os exemplos [completo](docs/exemplos/checklists-importacao.json) e [parcial](docs/exemplos/checklists-importacao-parcial.json) e as [instruções de produção com IA](docs/producao-de-checklists-com-ia.md).

Em **Roteiro**, use **Exportar contexto editorial** para compartilhar os IDs do projeto com uma ferramenta de pesquisa. **Importar roteiro** abre um arquivo JSON ou analisa o texto colado. Confira as diferenças, a ordem e os vínculos antes de confirmar. **Exportar roteiro** salva o roteiro inteiro ou a seleção e permite copiar o JSON. A seleção também permite preencher avisos em massa.

Consulte o [manual de intercâmbio](docs/importacao-de-roteiros.md), o [schema](docs/contratos/roteiros-importacao.schema.json), os [exemplos](docs/exemplos/roteiros-importacao.json), o [contexto editorial](docs/contexto-editorial.md) e as [instruções de produção com IA](docs/producao-de-roteiros-com-ia.md).

Em **Conquistas**, use **Importar conquistas** para abrir um arquivo JSON ou CSV ou colar JSON. Confira as edições, as chaves Steam e as diferenças antes de confirmar. Selecione várias conquistas para editar a cobertura, a expansão, a visibilidade, o grau e o Gamerscore. **Exportar conquistas** salva o conjunto escolhido ou copia o JSON. Cada lote confirmado ocupa uma ação de desfazer.

Consulte o [guia de intercâmbio](docs/importacao-de-conquistas.md), o [contrato JSON](docs/contratos/conquistas-importacao.schema.json), os exemplos [JSON](docs/exemplos/conquistas-importacao.json) e [CSV](docs/exemplos/conquistas-importacao.csv) e as [instruções de produção com IA](docs/producao-de-conquistas-com-ia.md).

O mantenedor usa o Studio para produzir guias reais e orientar as próximas correções. A avaliação para distribuição pública começa quando a Casa da Platina atingir a versão 1.0.0. Consulte a [estratégia da beta, execução e backups](docs/estrategia-de-beta-interna.md) e o [histórico de alterações](docs/changelog.md).

A RC.2 passou em 110 testes automatizados e compilou em debug e release no Windows. A aprovação técnica integral continua pendente. Consulte o [relatório da RC.2](docs/estabilizacao-rc2.md), a [matriz de resolução](docs/matriz-rc2.md), a [auditoria de segurança](docs/seguranca.md) e as [medições de desempenho](docs/desempenho.md). O [relatório da RC.1](docs/estabilizacao-rc1.md) preserva a linha de base.

Em **Mapas**, crie um mapa opcional ou importe a fonte anunciada no catálogo. Adicione uma região, selecione uma imagem da biblioteca e crie uma camada. Use **Novo marcador** para posicionar pontos em pixels da imagem original. Confirme o título, a descrição, os vínculos e os spoilers. **Reposicionar**, **Duplicar** e **Conferir na prévia** ficam nas propriedades do ponto. Consulte o [editor de mapas e os cenários pendentes](docs/mapas.md).

Em qualquer seção do guia, use **Visualizar na Casa da Platina**. Na primeira abertura, selecione o executável da Casa da Platina com suporte ao protocolo editorial 1. O Studio envia a versão atual do rascunho, inclusive as alterações em memória e as imagens locais usadas. Para consultar novas edições, clique novamente. Cada abertura cria uma janela independente. Use **Trocar executável** para escolher outra instalação.

Durante a autoria de Sekiro, a conversão para PNG fez o conjunto de imagens ultrapassar o limite da visualização. Como solução provisória, a beta 0.11.1 aceita **16 MiB por PNG, 64 MiB no conjunto e 96 MiB por pedido JSON**. Para rascunhos maiores, use **Trocar executável** e selecione a versão atualizada da Casa da Platina. A biblioteca do Studio mantém os limites de 12 MiB por imagem e 32 MiB no total.

**Prévia interna** mantém a simulação do Studio disponível. **Voltar à edição** ou Esc fecha o diálogo. Consulte a [configuração, os limites e as diferenças entre as visualizações](docs/previa.md).

Em **Informações gerais**, abra **Sobre a platina e informações do jogo**. Cada clique em **Adicionar parágrafo** cria um campo numerado. Use a alça ou **Subir** e **Descer** para ordenar os textos. **Adicionar informação** cria um registro com título e texto. Consulte o [editor de informações gerais](docs/editores.md).

Em **Validação**, filtre erros, avisos e informações. Abra o registro indicado e compare o rascunho com a referência importada. A revisão do guia fica em **Informações gerais**. A revisão independente do mapa também pode ser editada em **Mapas**.

Em **Publicação**, confira as edições, os destinos das mídias e as declarações editoriais. **Exportar contribuição** cria uma pasta exclusiva com as fontes do guia e do mapa aplicável, a entrada de catálogo separada, as imagens locais usadas e o relatório em português. A aprovação e a publicação cabem ao mantenedor. Consulte o [fluxo da 0.7.0](docs/publicacao.md).

Em **Mídias**, importe imagens para o projeto, registre URLs oficiais e consulte os vínculos com catálogo, ficha, galeria, conquistas, roteiro e mapa. Selecione as imagens diretamente nos editores. O roteiro aceita URLs do YouTube para preencher o ID e os tempos. A galeria mostra repetições e pendências do contrato.

Em **Fontes e créditos**, organize referências por grupo, componha atribuições e registre as conferências editoriais. As notas de instruções, mídias e autorização ficam no projeto. O painel **Validação** apresenta os diagnósticos automáticos.

O arquivo de projeto inclui as imagens locais. Prepare o destino de cada imagem usada e salve uma cópia para revisão. A exportação de JSON avisa quando há imagens pendentes e deixa seus endereços vazios. Consulte o [fluxo de mídias e fontes](docs/midias.md).

**Checklist** reúne listas, itens e propriedades em três painéis. Crie objetivos e colecionáveis, escolha as edições aplicáveis e associe conquistas. Pesquise por texto ou ID, filtre por referências ou pendências e reorganize pela alça ou pelos botões. **Adicionar vários itens** apresenta uma prévia com IDs e possíveis repetições antes de incluir o lote em uma única alteração.

O Studio protege a identidade e a lista de origem dos itens importados. Consulte os capítulos, etapas e marcadores vinculados antes de excluir ou transferir itens novos. Os editores compartilham os objetos brutos e o histórico da sessão.

Na RC.2, o fluxo de autoria de Farol da Serra usou os seletores nativos do Windows. O ensaio incluiu a criação do projeto, o salvamento, a reabertura, a simulação e a exportação em uma sessão com acesso externo indisponível.

Crie um rascunho, importe fichas oficiais genéricas com catálogo e mapa, ou continue de um projeto recente. O Studio salva alterações automaticamente, oferece recuperação de rascunhos, protege o fechamento e mantém um histórico local para projetos com destino. Projetos da 0.1.0 abrem no mesmo formato.

Em **Antes de começar**, escreva o aviso inicial, organize recomendações e orientações de acompanhamento e monte o plano de ação opcional. Em **Roteiro**, selecione um capítulo ou etapa, escreva instruções individuais e configure a conferência, os avisos e as referências de mídia. Pesquise no roteiro inteiro e reorganize o conteúdo pelas alças ou pelos botões de ordem.

Associe conquistas, expansões, listas e itens ao roteiro. O Studio preserva etapas antigas sem ID e mantém a cobertura das chaves Steam. O projeto continua no formato 1.

Desfaça e refaça alterações na sessão. O validador oficial indica pendências e verifica a compatibilidade com a revisão importada. Exporte cópias JSON de guias ou rascunhos. Arquivos de formatos legados, instaláveis e desconhecidos ficam disponíveis para consulta e exportação do original.

## Executar no Windows

Para uso pessoal em Windows x64 com Microsoft Edge WebView2 Runtime atualizado, abra `src-tauri\target\release\casa-da-platina-studio.exe` com um duplo clique. O executável dispensa instalação do Studio. Os projetos ficam no destino escolhido e os dados locais em `%LOCALAPPDATA%\com.casadaplatina.studio`.

Para compilar, use Node.js 24 ou posterior, pnpm 10, Rust estável com o alvo MSVC e Microsoft C++ Build Tools. [Pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/)

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` inicia a janela desktop. `pnpm dev:web` abre a interface para desenvolvimento no navegador, com as operações nativas indisponíveis. Depois de instalar as dependências, o Studio trabalha com arquivos locais.

## Conferir alterações

```powershell
pnpm verificar-tipos
pnpm compilar:web
pnpm testar
pnpm testar:referencias
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets -- -D warnings
pnpm exec tauri build --debug --no-bundle
pnpm exec tauri build --no-bundle
```

`pnpm testar:referencias` lê a revisão fixada de um checkout local da Casa da Platina. Consulte [como indicar o checkout](docs/contrato-e-fluxo-editorial.md#verificação-e-atualização-do-contrato).

Para abrir o executável local, use `& .\src-tauri\target\release\casa-da-platina-studio.exe`. O debug fica em `src-tauri\target\debug`. Para ensaios isolados em debug, defina `PLATINA_STUDIO_DADOS_DEBUG` e `WEBVIEW2_USER_DATA_FOLDER` com diretórios absolutos separados antes de iniciar o aplicativo.

## Documentação

- [Mapas raster e aceitação pendente da 0.9.0](docs/mapas.md)
- [Visualização na Casa da Platina e prévia interna](docs/previa.md)
- [Validação, revisão, contribuição e aceitação pendente da 0.7.0](docs/publicacao.md)
- [Mídias, fontes, créditos e aceitação pendente da 0.6.0](docs/midias.md)
- [Checklists, colecionáveis e seleção múltipla](docs/checklist.md)
- [Preparação, roteiro e aceitação da 0.4.0](docs/roteiro.md)
- [Metadados, edições, expansões, conquistas e Steam](docs/editores.md)
- [Arquitetura, formato de projeto e desenvolvimento](docs/arquitetura.md)
- [Salvamento, recuperação, recentes, histórico e atalhos](docs/gerenciamento-de-projetos.md)
- [Contrato oficial, validação e fluxo editorial](docs/contrato-e-fluxo-editorial.md)
- [Roadmap e estabilização](docs/roadmap.md)
