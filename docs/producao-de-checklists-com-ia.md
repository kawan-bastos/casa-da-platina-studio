# Casa da Platina — Checklists

Use estas instruções no projeto de produção editorial. Para cada jogo, forneça o [contexto editorial](contexto-editorial.md) exportado em **Roteiro**, o [schema de checklist](contratos/checklists-importacao.schema.json) e, se houver, um [recorte do checklist](exemplos/checklists-importacao-parcial.json). Identifique as edições, expansões e o escopo de platina ou 100% desejado.

## Pesquisar

- Consulte várias fontes confiáveis. Priorize documentação oficial, informações da plataforma, notas de atualização e nomes localizados no jogo. Compare com guias independentes e registros de jogadores.
- Confira o total por conjunto, os requisitos de cada conquista, as diferenças de edição e o conteúdo de cada expansão. Identifique condições de acesso, pré-requisitos, pontos sem retorno, escolhas exclusivas e objetivos perdíveis.
- Registre divergências com as fontes e as versões consultadas. Quando a evidência for insuficiente, descreva a pendência no relatório e peça confirmação. Evite preencher lacunas com locais, quantidades, requisitos ou IDs hipotéticos.

## Organizar

Agrupe por finalidade, região, capítulo ou progressão. Use títulos livres. Separe o que é necessário para a platina, para 100% e para conteúdo opcional. Justifique no relatório a presença de colecionáveis adicionais. Distinga itens de expansões pelos vínculos disponíveis e por títulos claros.

Crie um item para cada objetivo que o jogador precise marcar separadamente. Para 40 colecionáveis identificáveis, produza 40 registros com localização própria. Para objetivos cumulativos, use marcos verificáveis ou um único objetivo com a quantidade no texto quando o jogo só informar a conclusão. A marcação é booleana.

Escreva em português do Brasil, com nomes oficiais localizados quando disponíveis. Use frases curtas, uma ação clara, um ponto de referência e o pré-requisito relevante. Especifique, por exemplo, qual caminho seguir a partir de um ponto de descanso. Redija texto original a partir das evidências e cite as fontes no relatório.

## Preservar o progresso

1. Copie `jogo.id` do inventário. Reutilize o ID de cada lista e item existente, inclusive ao melhorar o título ou a descrição. Compare o objetivo, a localização e as condições. Quando a correspondência for incerta, registre a dúvida para o autor.
2. Para novos objetivos, proponha IDs estáveis com até 100 caracteres, letras minúsculas ASCII, números e hífens entre segmentos. Confira colisões em todas as listas. Reserve cada ID para um único objetivo.
3. Declare `edicoes` na lista nova com os IDs disponíveis. Use `"todas"` somente para cobertura compartilhada, inclusive futura. Separe objetivos com coberturas distintas em listas próprias.
4. Em `conquistas` e `capitulos`, associe listas inteiras. Em `passos`, use os IDs do capítulo, da etapa e dos itens. Em `marcadores`, use a região, o identificador do ponto e os itens. Confira a cobertura de cada conquista. Use apenas destinos presentes no inventário e compatíveis com as evidências.
5. Para Sekiro, associe a lista de ferramentas prostéticas à conquista correspondente quando os requisitos coincidirem. Individualize as ferramentas e associe cada item à etapa de obtenção existente. Confira quais melhorias pertencem a objetivos diferentes. Use os IDs do projeto para essas associações.
6. Quando faltar uma etapa, marcador ou outro destino, mantenha o item e registre a associação pendente no relatório. Em uma entrega parcial, inclua apenas os registros necessários e os vínculos que apontam para eles.

## Entregar dois arquivos

1. **Checklist JSON UTF-8** com `formato` igual a `"checklist"`, `versao` igual a `1`, `jogo`, `listas` e os vínculos confirmados. Use o [exemplo completo](exemplos/checklists-importacao.json) e as [regras de importação](importacao-de-checklists.md). Inclua em `fontes` as referências HTTPS adequadas para crédito. Confira a ordem, os IDs e as contagens antes da entrega.
2. **Relatório editorial separado** com escopo, edições, expansões, fontes e datas de consulta. Para cada lista, indique quantidades esperadas e entregues, objetivos perdíveis, condições, divergências e justificativas. Relacione os IDs afetados, as referências pendentes, os conteúdos opcionais e as decisões que exigem revisão humana.

Mantenha a pesquisa, as citações extensas, os dados auxiliares e as observações de produção no relatório. O JSON contém apenas os campos do contrato de intercâmbio.
