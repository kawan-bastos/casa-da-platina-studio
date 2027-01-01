# Contrato oficial e fluxo editorial

## Revisão incorporada

O núcleo vem do commit `b6020645d944047829c8f04c8f45bf6b5e5da891` da Casa da Platina. O commit de aceitação `5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d` altera apenas documentação. A verificação editorial da cobertura por plataforma já está em `b602064`. A cópia preserva os caminhos e o conteúdo dos blobs oficiais de `src/contrato-dos-guias/`, `src/midias-dos-guias-oficiais.ts` e `src/validacao-do-guia-online.ts`. [Manual de integração](https://github.com/kawan-bastos/casa-da-platina/blob/5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d/docs/integracao-com-o-studio.md) · [Aceitação](https://github.com/kawan-bastos/casa-da-platina/blob/5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d/docs/aceitacao-integracao-studio.md)

## Fluxo no Studio

O [schema de informações 1](contratos/informacoes-importacao.schema.json) reúne propostas para o catálogo e a ficha. O [manual](importacao-de-informacoes.md) descreve os destinos, as referências de leitura e as restrições de atualização. A sessão aplica os campos selecionados ao contrato existente. O formato do projeto, a contribuição e o protocolo de visualização conservam suas versões.

O [schema de marcadores 1](contratos/marcadores-importacao.schema.json) define o intercâmbio de autoria. O [contexto editorial 2](contratos/contexto-editorial.schema.json) inventaria o projeto. O formato oficial de mapa 2 recebe somente os pontos confirmados, com `x` e `y` no próprio marcador. Os campos de pesquisa, a base de origem, o estado editorial e a fila pertencem ao projeto. A publicação conserva o contrato incorporado e a revisão independente do mapa.

1. Crie o projeto ou selecione a fonte editorial com `ficha` ou o pacote publicado no esquema 2. Ao importar, o Studio guarda a identidade e a revisão do pacote. O nome do arquivo editorial pode sugerir o ID para a seleção posterior.
2. Adicione a entrada individual ou selecione o jogo em um catálogo de esquema 1. Título, estimativas, plataformas, coleção e destaque vêm da entrada bruta. Se o catálogo anunciar um mapa, importe o arquivo correspondente. Guia e mapa possuem revisões independentes.
3. Edite os [metadados, edições, expansões e conquistas](editores.md) e salve o projeto mesmo se houver pendências. O Studio conserva a revisão importada para comparação. Os IDs publicados e as chaves Steam permanecem nos objetos originais.
4. Confira o painel de validação. **Rascunho incompleto** indica insuficiência estrutural ou de arquivos. **Estrutura válida** indica leitura estrutural aceita com uma pendência de publicação. **Exportável para revisão editorial** indica aceitação pelas verificações locais disponíveis, incluindo a comparação com a referência do projeto quando fornecida.
5. Exporte cópias. A pasta criada para a operação contém `guia-<id>.json`, `catalogo-<id>.json` e `mapa-<id>.json`, conforme os arquivos presentes. Sem ID identificado, os nomes ficam `guia.json`, `catalogo.json` e `mapa.json`. Projetos em leitura recuperam o conteúdo em `original.json`.

6. Use [Publicação](publicacao.md) para a contribuição formal. A entrada fica separada, as fontes de esquema 2 saem sem os campos do envelope e as imagens locais preparadas acompanham os dados.

A exportação de cópias é permissiva para permitir que o autor recupere os dados de rascunho. A fonte e o pacote importado conservam sua forma original, inclusive o envelope quando presente. A operação mantém a revisão atual do conteúdo, inclusive em uma exportação sem edição.

Desde a 0.4.0, use [Antes de começar e Roteiro](roteiro.md) para escrever a preparação e as etapas. O painel distingue campos pendentes de valores inválidos pelo primeiro diagnóstico disponível. A revisão pública é editada manualmente.

## Intercâmbio de conquistas

O [contrato editorial de conquistas](importacao-de-conquistas.md) tem versão própria. A importação distribui os dados pelos campos existentes de conquistas, edições Steam, fontes e biblioteca. A validação oficial continua exigindo descrição, capítulo, cobertura de edições e correspondências Steam completas para publicação. O intercâmbio permite rascunhos com pendências. Consulte o [schema](contratos/conquistas-importacao.schema.json) para a estrutura do arquivo.

## Intercâmbio de roteiros

O [contrato de roteiro](importacao-de-roteiros.md) e o [inventário editorial](contexto-editorial.md) têm versões próprias. A ficha recebe capítulos e passos, as conquistas recebem seus destinos e os marcadores recebem os vínculos do mapa. A posição legada é uma indicação de revisão exclusiva do intercâmbio. O [schema de roteiro](contratos/roteiros-importacao.schema.json) descreve os campos recebidos. A validação oficial avalia o guia completo.

## Intercâmbio de checklists

O [schema de checklist](contratos/checklists-importacao.schema.json) descreve o arquivo editorial versão 1. A [importação](importacao-de-checklists.md) grava listas e itens em `ficha.listas`. As referências de lista pertencem a conquistas e capítulos. As de item pertencem a etapas e marcadores. Os IDs de edição ficam na lista e a expansão é identificada pelos destinos vinculados. O [contexto editorial](contexto-editorial.md) fornece os IDs de referência.

## Conferência editorial e publicação

A partir da 0.6.0, [Mídias e Fontes e créditos](midias.md) permitem completar a galeria e registrar as conferências. O Studio projeta apenas as referências locais dos campos oficiais de mídia para as cópias de revisão. As imagens com destino preparado exigem entrega separada. As demais referências locais ficam vazias nas cópias JSON e geram um aviso antes da exportação.

O Studio usa `lerEntradaDoCatalogo`, `validarFichaOficial` e `validarMapaOficial` para a leitura estrutural, `validarPublicacaoDeGuia` para o conjunto atual e `conferirRevisaoDeGuia` para a compatibilidade com os dados importados. O validador fornece um problema por chamada. Caminho, código e mensagem aparecem no painel. O Studio compara as versões informadas nos envelopes e aplica a regra de incremento do publicador quando o conteúdo bruto muda. Alterações restritas aos metadados do catálogo podem manter a revisão.

Entregue os arquivos ao mantenedor para conferir instruções, fontes, permissões de uso e a base oficial anterior. O mantenedor incorpora a entrada ao catálogo, confirma as mídias e executa o fluxo de publicação do aplicativo principal. O publicador confere a revisão do Git, monta os envelopes para o Pages e verifica o tamanho do catálogo completo, que não está disponível para o Studio quando somente uma entrada é importada. [Contrato dos guias](https://github.com/kawan-bastos/casa-da-platina/blob/5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d/docs/contrato-dos-guias.md) · [Revisar uma exportação do Studio](https://github.com/kawan-bastos/casa-da-platina/blob/5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d/docs/publicar-guias-no-github-pages.md#revisar-uma-exportação-do-studio)

## Verificação e atualização do contrato

Por padrão, `pnpm testar:referencias` procura um checkout vizinho chamado `Casa-da-Platina`. Para apontar para outro, defina `CASA_DA_PLATINA_CHECKOUT` no shell antes de rodar a suíte. O checkout precisa conter o commit fixado. Os testes leem objetos por `git show`. A Short Hike cobre passos sem ID e chaves Steam. Elden Ring cobre edições, vínculos e cartografia em blocos.

Para atualizar, revise as mudanças no contrato e nas notas de integração e escolha um único commit aprovado. Copie os caminhos oficiais dessa revisão (por exemplo, via `git archive`), atualize `revisaoDoContrato` em `src/editorial/projeto.ts` e registre a decisão neste documento. Compare todos os arquivos com os blobs do commit, execute as suítes e teste a abertura de projetos salvos pela versão anterior. Uma mudança incompatível no formato interno exige uma versão de projeto nova com migração explícita.
