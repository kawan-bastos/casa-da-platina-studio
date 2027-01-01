# Editores de informações gerais, edições, expansões e conquistas

Abra um projeto e escolha uma seção na lateral. O cabeçalho reúne as operações de arquivo e o histórico da sessão. O rodapé mostra o estado da gravação. Em janelas estreitas, as propriedades ficam abaixo da lista. Selecione **Validação** para consultar as pendências e o primeiro problema devolvido pelo contrato. Quando houver um editor correspondente, **Ir ao editor** abre a seção e seleciona o registro indicado.

## Informações gerais

Na 0.16.0-beta.1, [Importar informações](importacao-de-informacoes.md) abre a revisão por grupo e campo. A descrição usa um único texto com linhas em branco entre parágrafos. A prévia interna apresenta esses parágrafos em sequência. **Exportar informações** permite selecionar os campos do projeto.

Edite nome, revisão, resumo de catálogo e descrição da ficha. A revisão segue o formato 1.0.0 e acompanha a versão do envelope quando ele existe. A dificuldade aceita valores maiores que zero até 10. O tempo em horas aceita valores maiores que zero até 10.000. O máximo é opcional e deve ser igual ou superior ao mínimo. A pergunta sobre perdíveis grava a resposta inversa em `semPerdiveis`.

O catálogo reúne coleção, destaque no carrossel, nomes usados nas buscas e fonte da dificuldade. Informe um nome de plataforma por linha e use HTTPS para a fonte. A ficha mantém informações em pares de título e texto e parágrafos sobre a platina. Use **Arquivos do guia** para anexar catálogo e mapa. Uma fonte importada sem catálogo permite editar a ficha enquanto aguarda a entrada correspondente.

### Sobre a platina e informações do jogo

Durante a autoria do guia de Sekiro, o botão de parágrafo gravava uma string vazia em `sobrePlatina`. O editor usava `ids` para ler a lista. Esse seletor exige texto com conteúdo depois de remover os espaços das extremidades. O novo campo desaparecia e a edição seguinte reconstruía a lista a partir dos textos visíveis.

Desde a 0.11.0-beta.1, **Adicionar parágrafo** acrescenta um campo numerado por clique. O componente `TextosOrdenados` lê o array bruto, incluindo strings vazias e espaços de projetos anteriores. Edite o texto, arraste pela alça ou use **Subir**, **Descer** e **Remover**. A remoção do último parágrafo retira o campo opcional da ficha. **Adicionar informação** cria um par de título e texto em `informacoes`.

Cada operação passa por `alterarGeral` e pela sessão do projeto. Desfazer, refazer, salvamento automático, recuperação e histórico seguem o fluxo comum. A validação oficial continua indicando os textos pendentes. A [visualização editorial](previa.md) omite os parágrafos em branco somente na cópia enviada.

A capa vertical e a arte panorâmica têm referências independentes. A entrada do catálogo tem prioridade sobre a ficha. A partir da 0.6.0, o [seletor de imagens](midias.md) também atende aos ícones de conquistas. Na prévia interna, cada imagem remota exige uma ação do autor.

## Plataformas e edições

Crie uma edição por variante do jogo e escolha Steam, Xbox ou PlayStation. O rótulo distingue as variantes. Por exemplo, PS4 e PS5 compartilham a família PlayStation. Criar, remover ou trocar a plataforma de uma edição sincroniza as famílias do catálogo na mesma operação. A sincronização mantém a grafia e a ordem das famílias ainda presentes. Use **Sincronizar** para corrigir uma divergência importada. A abertura e a navegação são operações de leitura.

A meta de platina aponta para uma conquista aplicável à edição e pertencente ao jogo base. A edição Steam apresenta o AppID e as chaves por conquista. Informe o AppID inteiro entre 1 e 4.294.967.295. Preencha as chaves oficiais com a capitalização original. Cada chave deve ser única na edição e conter até 128 letras, números, hífens ou sublinhados. **Só pendentes** mostra as correspondências ausentes ou inválidas. A cobertura considera apenas as conquistas aplicáveis. O Studio usa dados fornecidos pelo autor, sem autenticação ou consulta à conta de jogadores.

## Expansões e conquistas

Cada expansão tem título e ID únicos na seção. O painel apresenta as referências de capítulos e conquistas. Para remover uma expansão nova, desvincule primeiro os capítulos em **Roteiro** e as conquistas em **Conquistas**.

A lista de conquistas mostra título, ID, escopo, expansão, grau PlayStation, Gamerscore, estado oculto, platina e pendências quando aplicáveis. A pesquisa ignora acentos e diferenças de caixa. Combine filtros por família, edição, expansão ou jogo base, grau, ocultas, preenchimento e Steam. A ordenação por título ou ID afeta a visualização. Para mudar a ordem exportada, limpe os filtros, selecione **Ordem do guia** e use **Subir** ou **Descer**.

**Todas as edições** omite a restrição e inclui edições futuras. Para restringir a cobertura, selecione as edições individuais. O grau, a descrição e o Gamerscore pertencem ao registro inteiro. Para variantes distintas, use **Duplicar** e ajuste o escopo. A cópia recebe novo ID e conserva os campos da conquista. As chaves Steam e a meta de platina ficam na edição original.

Os seletores mostram capítulos, passos identificados do capítulo escolhido e listas que cobrem todas as edições aplicáveis. Desvincule os passos antes de trocar de capítulo. Em um guia novo, deixe o capítulo pendente até cadastrar o roteiro. A ausência de listas permite manter os vínculos opcionais em aberto.

Na 0.5.0, use **Abrir lista** para editar uma lista vinculada. O [editor de checklists](checklist.md) também permite associar e desvincular conquistas. Ao criar uma edição, confira a cobertura das listas das conquistas aplicáveis a todas as edições.

### Seleção múltipla e edição em massa

Marque as caixas ao lado das conquistas ou use **Selecionar visíveis** para acrescentar o resultado da pesquisa e dos filtros à seleção. Alterar os filtros preserva a seleção anterior. **Limpar seleção** desmarca todos os registros. Clique no título para continuar a edição individual.

Abra **Editar selecionadas** e defina os campos que deseja mudar. Para restringir plataformas, escolha as edições de cada família. A opção **Todas, inclusive futuras** remove a restrição. Escolha a expansão ou o jogo base, o estado oculto, o grau e o Gamerscore conforme as edições aplicáveis. Um campo em **Manter** conserva o valor individual. O campo de Gamerscore vazio também conserva o valor.

Confira os registros afetados e as diferenças antes de aplicar. Resolva incompatibilidades de cobertura, chaves, platina e listas antes de confirmar. IDs e chaves individuais ficam nos editores próprios. Consulte [importação e exportação em massa](importacao-de-conquistas.md).

## Identidade, histórico e validação

O Studio sugere IDs com até 100 caracteres, letras minúsculas, números e hífens entre segmentos. Para colisões na seção, acrescenta um sufixo numérico. O título pode mudar sem alterar o ID. O painel indica **Novo**, **Importado** ou **Modificado** por comparação com a referência original. Trate o original importado como publicado. O Studio protege seus IDs, plataformas das edições, metas de platina, AppIDs, chaves Steam e cobertura publicada.

A remoção ou mudança de ID de registros novos exige a resolução dos vínculos diretos. O painel consulta checklists, conquistas, capítulos, platina, Steam e marcadores do mapa conforme o tipo. A troca de plataforma pede confirmação. Uma mudança na finalidade de uma conquista exige revisão humana.

Cada comando copia apenas os caminhos alterados no JSON bruto e entrega um projeto à sessão. Campos desconhecidos e estruturas alheias à operação permanecem no projeto. O histórico de sessão guarda até 100 alterações em memória. **Desfazer** e **Refazer** passam pela mesma fila de salvamento. O histórico local em disco continua disponível para projetos com destino.

Os avisos de preenchimento da lista são verificações locais. O painel consulta o contrato oficial e a revisão importada. Uma ficha alterada exige incremento manual da revisão antes de ficar pronta para revisão editorial. **Exportar cópias** preserva também rascunhos incompletos. O estado de validação indica a aptidão editorial. A publicação formal segue o fluxo do aplicativo principal.

## Verificação no Windows

Os resultados abaixo correspondem à versão 0.3.0. Consulte a [aceitação da versão 0.4.0](roteiro.md#aceitação-no-windows).

| Verificação | Resultado |
| --- | --- |
| `pnpm testar` | 25 testes aprovados, incluindo edição, filtros com 500 conquistas, proteção de vínculos, histórico de sessão e recuperação. |
| `pnpm testar:referencias` | 5 testes aprovados. Comparação dos blobs oficiais, reexportação com e sem edição de A Short Hike e Elden Ring, preservação de fontes legadas. |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked` | 9 testes aprovados, incluindo snapshots e proteção de gravação. |
| TypeScript, build web, formatação Rust e Clippy | Aprovados. |

Na janela Tauri de depuração, em perfil isolado, foram exercitados a criação de um guia, a navegação pelas quatro seções, a criação de edição Steam, expansão e conquista, a sincronização do catálogo e a indicação de pendência Steam. A alteração do estado oculto foi desfeita e refeita. O rascunho foi fechado e recuperado pelo Início. A conquista continuou oculta. Os testes automatizados cobrem a reexportação das referências. A prévia remota e o fluxo completo de publicação ficaram fora da verificação interativa.
