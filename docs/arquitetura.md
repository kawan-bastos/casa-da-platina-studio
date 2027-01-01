# Arquitetura do Studio

O Studio é um aplicativo desktop independente. React, TypeScript e CSS compõem a interface. Vite serve e compila os estáticos. Tauri 2 e Rust mantêm a janela, os diálogos e as operações locais. O aplicativo usa o identificador `com.casadaplatina.studio` e arquivos escolhidos pelo autor.

## Diretórios

O [intercâmbio de informações](importacao-de-informacoes.md) usa uma tabela de destinos em `intercambio-informacoes.ts`. A leitura confere o envelope e os grupos. `lote-informacoes.ts` resolve referências e prepara propostas sobre o rascunho atual. A confirmação reaplica a seleção com as operações dos editores e a sessão verifica a identidade do projeto antes da troca. O histórico, o salvamento e a recuperação usam o projeto 1. A revisão é transitória.

`exportar-informacoes.ts` projeta os campos selecionados e reaproveita a leitura do intercâmbio. Listas sem identidade admitem inserção ou atualização explícita. A chave de captura e o endereço de fonte permitem detectar duplicatas. A projeção mantém referências locais opacas. A contribuição usa a projeção de mídias e a validação oficial.

O [intercâmbio de marcadores](importacao-de-marcadores.md) usa `intercambio-marcadores.ts` para leitura estrita, `lote-marcadores.ts` para indexação, revisão e aplicação e `exportar-marcadores.ts` para a seleção editorial. O editor compartilha a câmera e os seletores de vínculos. A revisão pagina os registros e a imagem usa a amostra existente. O SHA-256 local é calculado sob demanda e mantido em memória por objeto de mídia.

A extensão opcional `cartografia` na raiz do projeto 1 contém `pendentes` e `pesquisas`. Cada pendência preserva o registro de intercâmbio e o sinalizador privado `fora`. A pesquisa confirmada usa o identificador do ponto. A ausência da extensão representa uma fila vazia. A abertura valida o formato e a unicidade dos IDs da fila. A sessão recebe uma única cópia após a confirmação e invalida as declarações editoriais. A serialização integral inclui a extensão nos arquivos, na recuperação e no histórico.

O mapa oficial continua em `rascunho.mapa`. A prévia, a projeção de mídias e a contribuição usam essa fonte. A validação consulta também a fila, sem incorporar pesquisa ou propostas ao conteúdo oficial. O [contexto editorial 2](contexto-editorial.md) oferece um inventário distinto.

| Caminho | Responsabilidade |
| --- | --- |
| `src/interface/` | Início, navegação, editores, seleção de catálogo, leitura de arquivos preservados e diagnósticos. |
| `src/editorial/` | Projetos, fila de gravação da sessão, leitura e escrita de JSON, importação, exportação e adaptação do validador. |
| `src/contrato-dos-guias/` | Cópia do núcleo oficial, acompanhado pelos dois módulos auxiliares na raiz de `src/`. |
| `src/nativo/` | Chamadas tipadas ao IPC do Studio. |
| `src-tauri/` | Diálogos nativos, gravações, armazenamento local, configuração e permissões da janela principal. |
| `testes/` | Testes do domínio editorial, do salvamento e das referências do aplicativo principal. |

O editor entrega cada edição à sessão observada por React. A sessão guarda o conteúdo atual e os números das últimas revisões gravadas no projeto e na recuperação. Cada edição substitui apenas os objetos do caminho alterado. Os validadores oficiais recebem objetos em memória. O Rust vincula o destino de escrita à sessão após seleção em diálogo ou abertura de um projeto autorizado. Os comandos de recentes e recuperação consultam os registros do Studio. Os comandos de histórico usam o caminho registrado na sessão. Nenhum campo editorial fornece um caminho de escrita. A capability da janela principal permite somente os comandos do Studio e a inscrição nos eventos de fechamento. A interface exibe conteúdo importado como texto.

O módulo `editorial/editores.ts` aplica as operações sobre objetos brutos e calcula seletores, dependências e filtros. `interface/edicao.tsx` coordena a navegação e a validação. `geral.tsx` edita os metadados. `colecoes.tsx` gerencia seleção, cadastro e ordem, com formulários em `propriedades.tsx`. A sessão recebe uma única alteração por operação, inclusive ao sincronizar edições e catálogo. Consulte os [editores](editores.md).

As operações de `editorial/preparacao.ts` e `editorial/roteiro.ts` preservam os objetos brutos. `interface/edicao.tsx` encaminha diagnósticos e mantém a seleção do roteiro ao navegar entre seções. `ordenacao.tsx` compartilha os controles de movimentação. Os formulários usam a mesma sessão e a mesma validação dos demais editores. Consulte [preparação e roteiro](roteiro.md).

O módulo `editorial/checklist.ts` indexa identidades e referências por ID. A interface em `interface/checklist.tsx` reaproveita o índice de vínculos enquanto conquistas, capítulos e mapa conservam a mesma referência. A seleção usa as chaves de sessão do roteiro. A prévia de um lote fica no diálogo e a confirmação envia um único projeto à sessão. Consulte [checklists](checklist.md).

Na 0.9.0, `editorial/mapas.ts` edita as coleções brutas do mapa. `editorial/cartografia.ts` e `interface/cartografia.tsx` compartilham a transformação e o plano raster com a prévia. A posição provisória fica em `interface/mapas.tsx` até a confirmação. Consulte [mapas](mapas.md).

## Execução no Windows

O build release do Tauri incorpora os arquivos de `frontendDist` ao executável. A configuração mantém `bundle.active` desativado e usa o WebView2 Runtime do Windows. O identificador `com.casadaplatina.studio` determina o diretório de dados locais. O Tauri usa esse diretório também para o perfil do WebView2 por padrão. Consulte [execução, dependências e backups](estrategia-de-beta-interna.md).

## Projeto local

Um arquivo UTF-8 com extensão `.platina-studio` contém JSON. `formato` é `casa-da-platina-studio`, `versaoProjeto` é `1` e `revisaoContrato` identifica o núcleo oficial usado para salvar. Estes campos são independentes de `versao`, `mapa.versao` e `versao_esquema` nos artefatos oficiais.

Na 0.6.0, `editorial/biblioteca.ts` indexa usos e projeta as referências locais para validação e exportação. `interface/imagem.tsx` compartilha os seletores. `midias.tsx` e `fontes.tsx` reúnem as novas áreas. O Rust cuida dos diálogos e da leitura e escrita de imagens. Consulte [mídias e fontes](midias.md).

Na 0.7.0, `editorial/validacao.ts` reúne os diagnósticos do contrato e as verificações auxiliares. `comparacao.ts` identifica alterações e `navegacao.ts` resolve os destinos. `editorial/publicacao.ts` prepara a contribuição para `src-tauri/src/contribuicao.rs`. As declarações e confirmações de URLs são campos opcionais do projeto. Consulte [validação e publicação](publicacao.md).

Na 0.8.0, `editorial/previa.ts` lê o rascunho diretamente e indexa referências para o renderizador em `interface/previa/`. A janela modal mantém o editor montado. A sessão de edição delimita o tempo de vida da simulação. O diálogo recebe o índice de mídias e os diagnósticos do editor, com um retorno para a navegação de correções. Consulte [prévia interativa](previa.md).

- Um projeto `tipo: "guia"` mantém os objetos brutos em `rascunho` e guarda os dados importados em `original`, quando disponíveis. Cada conjunto contém `guia` e pode conter `catalogo` e `mapa`. `origem` registra os nomes dos arquivos importados. `idSugerido`, quando presente, deriva do nome de uma fonte e auxilia a seleção de catálogo. O ID anunciado pelo catálogo ou pelo pacote tem precedência.
- Um projeto `tipo: "leitura"` preserva o valor integral em `original` e registra o tipo reconhecido e o nome do arquivo. A consulta na tela mostra até 24 mil caracteres. A exportação inclui o valor inteiro.

Os objetos importados preservam campos desconhecidos, valores nulos, ausências, listas e números JSON acima da precisão de `Number`. Essa preservação usa `JSON.parse` com acesso ao token original e `JSON.rawJSON`, disponíveis no WebView2 atualizado. Espaçamento e escapes podem variar na serialização. [Referência de JSON.rawJSON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/rawJSON)

## Intercâmbio e limites

O módulo `editorial/intercambio-conquistas.ts` converte JSON e CSV para a mesma estrutura temporária. O leitor confere propriedades, tipos e referências. `editorial/lote-conquistas.ts` resolve os alvos por ID e chave Steam, simula as alterações com `guardarRegistro` e usa a biblioteca para conferir as URLs. O resultado confirmado agrega as chaves por edição e preserva os objetos brutos. As fontes entram no grupo Conquistas da ficha.

O editor em `interface/colecoes.tsx` mantém a seleção por ID. Os diálogos de `interface/lote-conquistas.tsx` são carregados sob demanda. Os ajustes de revisão ficam em memória. A confirmação envia um único projeto ao fluxo normal da sessão. O IPC usa leitura UTF-8 limitada e gravação atômica em destino novo. Consulte o [intercâmbio de conquistas](importacao-de-conquistas.md).

O fluxo de exportação cria uma pasta própria para cada tentativa e remove os arquivos parciais se detectar uma falha durante a escrita. Cada arquivo exportado é aberto em modo de criação exclusiva. O código nativo verifica nomes e extensão antes de montar os caminhos de saída.

Cada origem JSON ou CSV de conquistas tem limite de 16 MiB e cada projeto, 128 MiB. Os limites oficiais dos pacotes são avaliados separadamente pelo contrato. O Studio 0.16.0-beta.1 mantém o formato interno 1 da versão 0.1.0. A recuperação e o histórico guardam o JSON integral em registros separados. Consulte [salvamento e gerenciamento de projetos](gerenciamento-de-projetos.md).

## Intercâmbio de roteiros

`intercambio-roteiro.ts` verifica a estrutura e usa o leitor JSON com detecção de chaves repetidas. `lote-roteiro.ts` resolve IDs por escopo e monta uma proposta em memória sobre os objetos originais. A inserção em bloco conserva a ordem dos registros anteriores e as chaves de seleção. A conferência de âncoras, a biblioteca, o editor de conquistas e as operações de mapa seguem as regras dos editores individuais.

O diálogo recalcula a proposta diante da seleção e impede a confirmação se a base mudou. A confirmação revalida o lote e entrega um único projeto à sessão. O histórico, a recuperação e os snapshots usam o formato 1. `exportar-roteiro.ts` projeta campos explícitos para o roteiro e o inventário. O diálogo nativo de exportação compartilha os limites e a gravação atômica de conquistas. Consulte o [contrato](importacao-de-roteiros.md).

## Intercâmbio de checklists

`intercambio-checklist.ts` usa o leitor de chaves únicas e as verificações estruturais do roteiro. A cobertura explícita `"todas"` permite distinguir a escolha de todas as edições da omissão em um lote parcial. A projeção em `exportar-checklist.ts` seleciona os campos oficiais e recorta as referências por ID. A expansão é inferida pelos destinos vinculados.

`lote-checklist.ts` indexa listas, itens e destinos e constrói a proposta por cópia dos objetos existentes. O ID de item tem escopo global. A mesclagem conserva as chaves de sessão e insere os novos registros em bloco. As operações do editor de checklist verificam a cobertura e as operações de conquista, roteiro e mapa acrescentam os vínculos nos objetos de origem. Uma falha descarta a proposta inteira.

O diálogo mantém as escolhas em memória e compara a base com o projeto atual. A confirmação confere o tamanho serializado e entrega a proposta à sessão em uma única chamada. A sessão invalida a conferência editorial anterior e alimenta o histórico, a recuperação e o salvamento automático. Os diálogos de roteiro e checklist compartilham entrada JSON, paginação e exportação nativa. Consulte o [contrato de checklist](importacao-de-checklists.md).

## Visualização editorial

`interface/edicao.tsx` entrega a revisão atual do projeto a `editorial/visualizacao.ts`. A projeção cria o envelope do protocolo 1 com os objetos internos de catálogo, ficha e mapa e as mídias usadas. A seleção de campos do catálogo exclui os metadados de publicação. As mudanças na projeção usam cópias dos caminhos afetados. A sessão continua responsável pela edição e pela persistência.

`biblioteca.ts` compartilha o percurso dos campos de mídia entre exportação e visualização. A visualização traduz referências `studio:` em `local:` com o mesmo ID e inclui uma entrada Base64 por imagem usada. O WebView2 decodifica a imagem e converte JPEG, WebP e AVIF em PNG com um canvas na resolução original. O Studio envia os bytes dos PNGs diretamente. O aplicativo principal verifica os PNGs e cria URLs locais para a janela editorial.

O comando Tauri `visualizar_guia` recebe o JSON e a opção de trocar o executável. A seleção nativa e a preferência privada determinam o caminho. O backend resolve o arquivo local e inicia o processo diretamente com o argumento fixo `--visualizacao-editorial`. A escrita UTF-8 na entrada padrão termina com o fechamento do pipe. A leitura da primeira linha da saída padrão ocorre em paralelo. A resposta `pronta` com versão 1 confirma a abertura. Uma tarefa aguarda o encerramento do processo mesmo após a resposta.

Os documentos e as imagens circulam em memória. O único registro persistente da integração é `visualizacao-editorial.json`, gravado atomicamente no perfil do Studio após a abertura. A janela editorial libera seus recursos ao fechar. Consulte o [fluxo de uso e limites](previa.md).

## Interface e contribuição

A interface usa grafite e azul-petróleo com ciano para ação e seleção, a partir da paleta do aplicativo principal. Preserve a navegação lateral, a área de edição e o painel de validação. Em janelas menores, o painel passa para uma coluna. Mantenha rótulos visíveis, feedback sobre arquivos e foco de teclado. Os botões da tela inicial correspondem a operações disponíveis.

Consulte os comandos de verificação no [README](../README.md). Para contribuir, descreva o fluxo afetado, execute os testes independentes e rode a suíte de referências quando houver mudança de importação, persistência ou contrato. Use dados sintéticos ou copie as referências por leitura dos blobs Git. Mudanças de contrato seguem o procedimento de atualização registrado no [fluxo editorial](contrato-e-fluxo-editorial.md).

## Verificação da RC.2

O ensaio desktop usou os comandos Tauri e os diálogos nativos. Os pontos de interrupção Rust são compilados apenas para testes. A inspeção das dependências diretas encontrou uso nos módulos, tipos, scripts e ferramentas de compilação. A separação entre armazenamento, sessão e contrato permaneceu suficiente para os testes. Consulte a [matriz da RC.2](matriz-rc2.md).
