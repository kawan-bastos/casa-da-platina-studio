# Checklist na Casa da Platina Studio

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Criar listas e itens

Abra **Checklist**. Selecione uma lista à esquerda para ver seus itens no centro e suas propriedades à direita. Selecione um item para editar o texto. **Editar lista** retorna ao título, à cobertura e às associações. Em janelas estreitas, o formulário passa para baixo dos registros.

1. Use **Nova lista** e informe o título. A lista começa vazia. O rascunho pode ser salvo nesse estado. Para concluir a ficha, cadastre ao menos um item.
2. Use **Novo item** para acrescentar um objetivo. O painel mostra o ID gerado. Alterar o texto preserva a identidade.
3. Marque **Colecionáveis** para gravar `colecionaveis: true`. O aplicativo principal destaca as listas marcadas e vinculadas ao capítulo em **Colecionáveis deste capítulo**. Uma lista comum também pode integrar o checklist, o roteiro e as conquistas.
4. Escolha as edições e confira as referências antes de mudar a cobertura ou remover conteúdo.

O contrato exige `ficha.listas`, que pode ser vazia. Cada lista tem `id`, `titulo` e `itens` obrigatórios, além de `edicoes` e `colecionaveis` opcionais. Cada item tem `id` e `texto`. Cartas, armas, equipamentos, receitas, animais, missões e tarefas são escolhas editoriais. A marcação é booleana. Expresse quantidades no texto ou em itens separados. O formato é plano e a cobertura pertence à lista inteira.

## Intercâmbio e seleção múltipla

Use **Importar checklist** para analisar um JSON completo ou parcial. A revisão permite escolher listas e itens, comparar alterações e associar conquistas, capítulos, etapas e marcadores. Confira o [manual de intercâmbio](importacao-de-checklists.md).

Marque as caixas junto aos registros para selecionar listas e itens de várias listas. Cada painel oferece a seleção dos registros visíveis pelos filtros atuais. A contagem inclui as marcações fora do filtro. **Limpar seleção** remove todas as marcas de seleção.

Use **Marcar listas como colecionáveis** ou **Retirar marca de colecionáveis** para alterar as listas marcadas em uma única ação. Para exportar, use **Exportar seleção** ou **Exportar checklist**. A marcação de uma lista inclui seus itens na exportação. Para exportar itens avulsos, marque apenas os itens.

## Cadastro em massa

Em **Adicionar vários itens**, cole um objetivo por linha. O Studio aceita quebras de linha do Windows, do Unix e retornos de carro isolados. A prévia descarta linhas em branco, retira espaços nas extremidades e mostra os IDs propostos. A comparação de possíveis duplicidades ignora caixa e acentos e considera a lista atual e o lote. Cada linha preenchida gera um item próprio, mesmo quando o texto se repete.

**Cancelar** ou Esc fecha o diálogo sem editar o projeto. **Adicionar** inclui o lote no final da lista e seleciona o primeiro item criado. Uma ação de desfazer remove o lote inteiro. A inclusão usa texto colado diretamente no editor.

## Pesquisa e ordem

Pesquise listas por título ou ID e itens da lista selecionada por texto ou ID. Use os filtros de edição e colecionáveis nas listas. Ambos os painéis permitem localizar registros com referências ou pendências. A pesquisa ignora acentos e diferenças de caixa. A seleção pode permanecer aberta fora do filtro. **Limpar filtros** recupera a visualização completa.

Os painéis mostram a ordem do guia. Para alterar a ordem, limpe os filtros do painel, arraste pela alça ou use **Subir** e **Descer**. A linha ciano indica o destino. Esc ou soltar fora da lista cancela o arraste. O Studio usa as chaves de seleção do roteiro para acompanhar os objetos durante a edição. Pesquisa, filtros e navegação são operações de leitura.

## Identidade e cópias

O Studio gera IDs de até 100 caracteres com letras minúsculas ASCII, números e hífens entre segmentos. A base vem do título ou texto. Em colisões, acrescenta um sufixo numérico. A unicidade das listas vale entre listas e a dos itens vale em toda a ficha. A geração reserva os IDs do rascunho, da referência importada e dos vínculos existentes, inclusive referências sem alvo.

O projeto conserva `original` ao salvar. Trate uma identidade importada como publicada. Preserve o significado do objetivo ao editar sua redação. O editor protege a remoção e a transferência desses registros. A revisão oficial confere também a permanência dos itens na lista original.

**Duplicar** cria novas identidades para a lista e todos os seus itens ou para o item selecionado. A cópia conserva campos desconhecidos, texto e propriedades aplicáveis. Os vínculos externos permanecem associados ao original. Recrie os necessários nos editores correspondentes.

## Edições e dependências

**Todas, inclusive futuras** omite `edicoes`. Uma seleção explícita grava os IDs escolhidos. O Studio mostra os nomes das edições. Uma seleção vazia aparece como pendência editorial. Uma lista importada deve conservar a cobertura publicada. Uma conquista precisa da lista em cada edição em que se aplica. Se uma nova edição criar conflito, amplie primeiro a cobertura da lista ou ajuste a conquista.

Em **Associar conquistas**, pesquise e marque os objetivos compatíveis. Desmarque para retirar o vínculo. A alteração usa o mesmo registro de **Conquistas**. A seção **Referências** abre a conquista, o capítulo ou a etapa correspondente. Em **Roteiro**, associe listas a capítulos e itens a etapas. **Abrir** leva ao registro do checklist, inclusive a partir de etapas sem ID.

A consulta de uma lista reúne seus vínculos e os dos itens. A consulta de um item mostra referências diretas. O índice considera `conquistas[].listas`, `capitulos[].listas`, `capitulos[].passos[].itens`, `mapa.regioes[].marcadores[].itens` e os campos opcionais `guia.listas` e `guia.itens` do marcador. O painel identifica região e marcador. A cartografia, os destinos, as coordenadas e os demais dados do mapa permanecem no objeto bruto.

A exclusão de uma lista nova exige ausência de dependências nela e nos itens. Para excluir ou transferir um item novo, resolva antes seus vínculos diretos. O diálogo informa o efeito sobre vínculos da lista de origem e mostra a cobertura do destino. A transferência conserva o ID e coloca o item no fim da outra lista. Uma lista que perde o último item fica pendente. Quando falta um mapa anunciado no catálogo, importe-o antes de excluir ou transferir. Na 0.9.0, abra o marcador no [editor de mapas](mapas.md) pelo vínculo do checklist.

## Persistência e validação

As alterações substituem apenas os objetos no caminho editado. A sessão recebe um único projeto por operação, inclusive para a cópia de uma lista, a transferência entre listas e o cadastro em massa. Desfazer e refazer usam o limite de 100 alterações. Salvamento automático, manual, recuperação e histórico local seguem a [fila de gravação](gerenciamento-de-projetos.md). A revisão pública continua sob controle do autor.

As indicações locais ajudam a encontrar registros incompletos, IDs repetidos e conflitos de cobertura. O painel **Validação** usa os [validadores oficiais](contrato-e-fluxo-editorial.md), com um diagnóstico por chamada. **Ir ao editor** encaminha problemas de listas e itens ao formulário correspondente. O painel distingue rascunho incompleto, estrutura inválida, estrutura válida e prontidão para revisão editorial. A comparação com a base importada depende dos arquivos disponíveis. O publicador confere a revisão anterior oficial.

## Aceitação pendente

O roteiro abaixo foi definido na versão original. A [matriz da RC1](matriz-de-aceitacao.md) registra os resultados parciais e as combinações ainda pendentes.

- [ ] Criar uma ficha, cadastrar listas comuns e coleções, editar títulos e textos, conferir IDs e salvar com lista vazia. Completar a lista e conferir a mudança de diagnóstico.
- [ ] Colar cinco cartas, linhas vazias, nomes repetidos e variantes com acentos. Conferir prévia, cancelamento, ordem e IDs. Desfazer e refazer o lote inteiro.
- [ ] Repetir o texto em listas diferentes, usar títulos longos e símbolos, conferir sufixos e limite de 100 caracteres. Importar uma ficha com IDs repetidos e conferir o diagnóstico e o bloqueio estrutural.
- [ ] Duplicar item e lista com campos extras. Conferir novas identidades, cobertura, ausência de novos vínculos externos e preservação dos originais.
- [ ] Arrastar listas e itens, cancelar com Esc e fora do painel, mover por botão e conferir ordem e seleção após desfazer e refazer. Pesquisar e filtrar sem alterar a exportação.
- [ ] Transferir item novo sem vínculos entre listas com coberturas distintas. Conferir o aviso, o ID, a ordem e a reversão conjunta. Retirar o último item e conferir a pendência de origem.
- [ ] Tentar excluir lista ou item com dependências. Conferir bloqueios por conquista, capítulo, etapa, marcador, mapa anunciado ausente e identidade importada. Desvincular explicitamente e repetir a operação permitida.
- [ ] Alternar entre todas as edições e uma seleção explícita. Conferir a inclusão de edições futuras, a proteção da cobertura publicada e a recusa de combinações incompatíveis em ambos os editores.
- [ ] Associar e desvincular conquistas, capítulos e etapas. Navegar nos dois sentidos e conferir os IDs gravados. Verificar os diagnósticos de referência inválida, incompatibilidade de revisão e prontidão editorial.
- [ ] Salvar um lote, aguardar a gravação automática, reabrir, recuperar e restaurar pelo histórico. Conferir proteção contra gravações concorrentes, fechamento seguro, limite de 100 alterações e revisão original.
- [ ] Abrir projetos das versões 0.1.0 a 0.4.0. Reexportar sem alterações e após uma edição pontual. Comparar campos desconhecidos, opcionais ausentes, metadados, expansões, ordem, chaves Steam e versões.
- [ ] Em A Short Hike, conferir `penas-do-inicio`, `penas-prateadas` e `peixes-do-diario`. Comparar listas comuns e coleções, vínculos de capítulos e conquistas, etapas sem ID e chaves Steam. Tentar remover e transferir itens publicados após salvar e reabrir.
- [ ] Em Elden Ring, localizar itens de etapas e marcadores, conferir edições e referências e comparar o mapa integral antes e depois da exportação. Incluir regiões, blocos de cartografia, terreno, zoom, coordenadas e destinos.
- [ ] Trabalhar com centenas de itens e várias listas. Conferir pesquisa, filtros combinados, edição contínua, seleção, rolagem, teclado, arraste, legibilidade e foco em Full HD e QHD.
