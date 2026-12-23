# Arquitetura do Studio

O Studio é um aplicativo desktop independente. React, TypeScript e CSS compõem a interface. Vite serve e compila os estáticos. Tauri 2 e Rust mantêm a janela, os diálogos e as operações locais. O aplicativo usa o identificador `com.casadaplatina.studio` e arquivos escolhidos pelo autor.

## Diretórios

| Caminho | Responsabilidade |
| --- | --- |
| `src/interface/` | Início, formulários iniciais, seleção de catálogo, leitura de arquivos preservados e diagnósticos. |
| `src/editorial/` | Projetos, leitura e escrita de JSON, importação, exportação e adaptação do validador. |
| `src/contrato-dos-guias/` | Cópia do núcleo oficial, acompanhado pelos dois módulos auxiliares na raiz de `src/`. |
| `src/nativo/` | Chamadas tipadas ao IPC do Studio. |
| `src-tauri/` | Diálogos nativos, arquivos, configuração e permissões da janela principal. |
| `testes/` | Testes do domínio editorial e das referências do aplicativo principal. |

O estado editorial fica em React e cada operação substitui apenas os objetos do caminho alterado. Os validadores oficiais recebem objetos em memória. Os únicos comandos de arquivo do IPC pedem a seleção da origem ou do destino em um diálogo nativo. A configuração disponibiliza quatro comandos à janela principal e mantém as permissões de plugins fora da interface web. A interface exibe conteúdo importado como texto.

## Projeto local

Um arquivo UTF-8 com extensão `.platina-studio` contém JSON. `formato` é `casa-da-platina-studio`, `versaoProjeto` é `1` e `revisaoContrato` identifica o núcleo oficial usado para salvar. Estes campos são independentes de `versao`, `mapa.versao` e `versao_esquema` nos artefatos oficiais.

- Um projeto `tipo: "guia"` mantém os objetos brutos em `rascunho` e guarda os dados importados em `original`, quando disponíveis. Cada conjunto contém `guia` e pode conter `catalogo` e `mapa`. `origem` registra os nomes dos arquivos importados. `idSugerido`, quando presente, deriva do nome de uma fonte e auxilia a seleção de catálogo. O ID anunciado pelo catálogo ou pelo pacote tem precedência.
- Um projeto `tipo: "leitura"` preserva o valor integral em `original` e registra o tipo reconhecido e o nome do arquivo. A consulta na tela mostra até 24 mil caracteres. A exportação inclui o valor inteiro.

Os objetos importados preservam campos desconhecidos, valores nulos, ausências, listas e números JSON acima da precisão de `Number`. Essa preservação usa `JSON.parse` com acesso ao token original e `JSON.rawJSON`, disponíveis no WebView2 atualizado. Espaçamento e escapes podem variar na serialização. [Referência de JSON.rawJSON](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/rawJSON)

## Gravação e limites

O Studio escreve um temporário na pasta escolhida, sincroniza os dados e publica o arquivo na mesma pasta. Uma nova gravação só substitui um destino existente do formato de projeto reconhecido. O fluxo de exportação cria uma pasta própria para cada tentativa e remove os arquivos parciais se detectar uma falha durante a escrita. Cada arquivo é aberto em modo de criação exclusiva. O código nativo verifica nomes e extensão antes de montar os caminhos de saída.

Cada origem tem limite de 16 MiB e cada projeto, 128 MiB. Os limites oficiais dos pacotes são avaliados separadamente pelo contrato. O salvamento atual é manual. O aviso de alterações pendentes ajuda a evitar o descarte ao fechar o projeto ou a janela. Uma interrupção do processo pode perder as alterações feitas desde o último salvamento.

## Interface e contribuição

A interface usa grafite e azul-petróleo com ciano para ação e seleção, a partir da paleta do aplicativo principal. Preserve a navegação lateral, a área de edição e o painel de validação. Em janelas menores, o painel passa para uma coluna. Mantenha rótulos visíveis, feedback sobre arquivos e foco de teclado. Os botões da tela inicial correspondem a operações disponíveis.

Consulte os comandos de verificação no [README](../README.md). Para contribuir, descreva o fluxo afetado, execute os testes independentes e rode a suíte de referências quando houver mudança de importação, persistência ou contrato. Use dados sintéticos ou copie as referências por leitura dos blobs Git. Mudanças de contrato seguem o procedimento de atualização registrado no [fluxo editorial](contrato-e-fluxo-editorial.md).
