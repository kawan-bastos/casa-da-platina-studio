# Preparação e roteiro na versão 0.4.0

## Antes de começar

Use [Importar preparação](importacao-de-informacoes.md) para selecionar o aviso, recomendações, acompanhamento e ações. Escolha o destino de cada bloco para atualizar um registro existente. **Exportar informações** começa com esses grupos selecionados. O plano permanece independente dos capítulos.

Escreva o aviso inicial em `ficha.preparacao.aviso`. Use **Novo bloco** para acrescentar recomendações. Em **Exibição**, escolha **Orientações de acompanhamento** para gravar `grupo: "acompanhamento"`. O aplicativo apresenta esses blocos na área de acompanhamento. A recomendação inicial omite `grupo`.

Cada bloco tem título e pelo menos um parágrafo. Selecione um bloco na lista para editar os parágrafos individualmente. **Duplicar** conserva o grupo e o conteúdo. Os indicadores de pendência apontam títulos e parágrafos vazios.

**Plano de ação** organiza a ordem recomendada em `preparacao.plano`. Cada ação tem título e parágrafos. Ao remover a última ação, o Studio omite o plano opcional. O aplicativo pode então usar os três primeiros capítulos ou o plano incluído de A Short Hike. Nesse guia, sem plano explícito, o aplicativo também trata o bloco “Como acompanhar” de forma especial.

## Roteiro

Na 0.13.0-beta.1, marque capítulos e etapas nas listas. **Preencher avisos** atua apenas nos registros marcados sem aviso. **Exportar roteiro** inclui todas as etapas de um capítulo marcado ou as etapas avulsas com seu capítulo. **Limpar seleção** encerra a seleção múltipla. Use [Importar roteiro](importacao-de-roteiros.md) para revisar um lote e [Exportar contexto editorial](contexto-editorial.md) para obter o inventário do projeto.

As listas de capítulos e etapas ficam ao lado do formulário em janelas largas. Em janelas estreitas, aparecem acima dele. Escolha um capítulo para editar título, local, expansão, aviso e listas. **Nova etapa** acrescenta um passo ao fim do capítulo. Use **Editar capítulo** para voltar às propriedades do capítulo.

Cada etapa tem título, localização, instruções ordenadas e uma conferência. Escreva uma ação por instrução e descreva na conferência o que o jogador deve observar. Os avisos de capítulo e etapa são opcionais. O formato usa texto simples.

A pesquisa ignora acentos e diferenças de caixa. Ela consulta títulos, locais, avisos, instruções e conferências. Selecione um resultado ou pressione Enter para abrir o primeiro. Esc limpa a busca. O painel **Validação** também pode abrir o registro indicado pelo primeiro diagnóstico do contrato.

## Ordem, duplicação e identidade

Arraste pela alça ao lado de um registro ou use **Subir** e **Descer**. A linha ciano indica a posição de inserção. Esc ou soltar fora da lista cancela. A ordem dos capítulos afeta a progressão e pode antecipar spoilers. O aplicativo salva o capítulo atual como unidade de progresso.

Cada capítulo recebe um ID único na ficha. Cada etapa nova recebe um ID único no capítulo. O Studio usa o título inicial e acrescenta um sufixo numérico em caso de repetição. Renomear um registro mantém sua identidade. O validador oficial confere os destinos. Em rascunhos com pendências anteriores, o Studio também verifica as âncoras com as funções oficiais de composição de URLs.

As etapas antigas sem ID continuam sem esse campo. **Atribuir ID** exige uma ação explícita. A Short Hike tem vínculos que dependem de títulos exatos. O Studio indica possíveis dependências pelas conquistas do capítulo sem passos explícitos. O autor precisa conferir o título e o objetivo antes de alterá-los. O registro local `passosIdentificados` protege a etapa identificada após reabrir o projeto. A exportação contém somente o ID oficial na etapa.

**Duplicar** cria novos IDs, inclusive para as etapas de um capítulo copiado. A cópia conserva textos, avisos, mídia e campos desconhecidos. Revise a expansão e a mídia no novo contexto. Listas, itens, conquistas e marcadores ficam associados ao original.

Os capítulos e passos importados têm remoção protegida. **Mover para outro capítulo** está disponível para etapas novas sem referências impeditivas nem itens vinculados. O Studio verifica a identidade no destino e acrescenta a etapa ao fim. A operação é reversível em uma única alteração. **Motivos do bloqueio** lista as dependências detectadas.

## Conquistas, checklists e mapa

Em **Conquistas**, associe uma conquista ao capítulo e selecione etapas identificadas desse capítulo. O roteiro e o editor de conquistas usam os mesmos objetos. A primeira etapa vinculada abre **Ver no roteiro** e a última recebe o cartão da conquista. Adicionar um vínculo coloca a etapa no fim da lista. Reordenar o roteiro mantém a ordem dos vínculos. A remoção da primeira referência pede confirmação. Desvincule as etapas antes de trocar o capítulo.

Use **Editar** no roteiro para abrir a conquista. Na conquista, **Abrir capítulo** e os botões de etapa levam ao roteiro. Os vínculos com checklists estão disponíveis quando o guia já tem listas. Pesquise por título, texto ou ID e filtre por edição. A cobertura acompanha a lista. A conquista precisa de listas disponíveis em todas as suas edições. O aplicativo exibe os itens conforme a edição em uso.

Na 0.5.0, use **Abrir** junto a uma lista ou item vinculado para acessar o [editor de checklists](checklist.md). O painel de referências permite voltar ao capítulo ou à etapa, inclusive quando a etapa importada carece de ID.

O painel de mapa consulta marcadores associados ao capítulo, à etapa e aos passos relacionados. Ele identifica revelações de spoilers e apresenta destinos entre pontos. Na 0.9.0, selecione uma referência para abrir o marcador no [editor de mapas](mapas.md).

## Fotos e vídeos

A foto exige endereço HTTPS aceito pela política oficial e descrição. Na 0.6.0, o [seletor de imagens](midias.md) permite associar uma imagem local e preparar o endereço depois. **Carregar prévia pela internet** solicita a imagem somente após o clique. Uma falha de carregamento aparece no painel. O vídeo exige ID do YouTube com 11 caracteres, título, canal e início em segundos inteiros a partir de zero. O fim opcional precisa ser posterior ao início. O resumo é opcional. **Usar URL** preenche o ID e os tempos a partir de um link do YouTube.

## Sessão e validação

Os editores aplicam alterações imutáveis ao caminho editado. As chaves de seleção em memória acompanham as versões do objeto durante a sessão. O histórico mantém até 100 alterações. Salvamento automático, manual e recuperação seguem a [fila de gravação](gerenciamento-de-projetos.md). O projeto conserva a revisão original e a exportação preserva campos desconhecidos e opcionais ausentes.

A validação apresenta **Rascunho incompleto**, **Estrutura inválida**, **Estrutura válida** ou **Exportável para revisão editorial**. A distinção entre ausência e valor inválido usa os primeiros problemas estruturais disponíveis por chamada. É possível salvar em qualquer estado. A revisão pública deve ser incrementada manualmente após alterações no conteúdo publicado.

## Aceitação no Windows

| Verificação | Resultado |
| --- | --- |
| `pnpm testar` | 37 testes aprovados. Inclui pesquisa e edição em 1.200 etapas, identidade, ordem, vínculos, mídia, sessão e recuperação. |
| `pnpm testar:referencias` | 6 testes aprovados. Comparação dos blobs oficiais e reexportação dos dois guias sem edição e após edição pontual. |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked` | 9 testes aprovados. |
| TypeScript, build web, formatação Rust e Clippy | Aprovados. |

Os testes preservaram as 16 etapas sem ID de A Short Hike, as chaves Steam e os dados de Elden Ring, incluindo a cartografia em blocos. A comparação usa a revisão `b6020645d944047829c8f04c8f45bf6b5e5da891`.

A conferência interativa usou Tauri em modo de depuração com arquivos web incorporados e perfil isolado. O projeto fictício O Farol de Inverno foi aberto pela recuperação. Foram conferidos a navegação, a troca de ordem de parágrafos por botão, o arraste de blocos e etapas, a seleção, desfazer, refazer, a gravação automática e a reabertura. A janela tinha 1320 × 860 pixels de área interna. A verificação em Full HD e QHD, a prévia remota e a edição interativa dos guias reais permanecem pendentes.
