# Contexto editorial

Para [produzir informações gerais](producao-de-informacoes-com-ia.md), use este inventário 2 com uma seleção de **Exportar informações**. Escolha apenas os textos, estimativas e blocos pertinentes à pesquisa. A seleção complementa o inventário sem ampliar o contexto com dados privados ou duplicar o projeto.

Em **Roteiro → Exportar contexto editorial**, salve `contexto-editorial.json` ou copie o JSON. Entregue o inventário à ferramenta de pesquisa com o contrato de [roteiro](contratos/roteiros-importacao.schema.json), [checklist](contratos/checklists-importacao.schema.json) ou [marcadores](contratos/marcadores-importacao.schema.json). O Studio identifica o inventário por `formato: "contexto-editorial"` e `versao: 2`. Para importar, produza o arquivo específico de cada seção.

Consulte o [schema do inventário](contratos/contexto-editorial.schema.json) e o [exemplo fictício](exemplos/contexto-editorial.json). As coleções aparecem mesmo quando vazias. O Studio inclui os campos disponíveis no rascunho.

| Campo | Conteúdo |
| --- | --- |
| `jogo` | ID e título do catálogo, quando disponível |
| `edicoes` | ID, rótulo, plataforma e ID da platina |
| `expansoes` | ID e título |
| `conquistas` | ID, título, descrição, estado oculto, grau, Gamerscore, edições, expansão, capítulo, passos e listas |
| `capitulos` | ID ou posição legada, título, local, expansão, listas e passos com identidade, título, localização e itens |
| `listas` | ID, título, edições, indicação de colecionáveis e itens com ID e texto |
| `mapa`, `camadas` | ID do mapa quando disponível, identificadores e títulos das camadas |
| `regioes` | Identificador, título, tipo raster ou blocos, base disponível e marcadores confirmados com camada, posição raster, vínculos e capítulo de revelação |
| `pendentes` | Região, camada, identidade, estado, vínculos propostos, decisão de exclusão e eventual posição com base de origem |

O marcador pode incluir `guia` com capítulo, passo numérico, listas e itens de mapas avançados. A versão 2 preserva esses campos e acrescenta o inventário raster. O contexto 1 exige nova exportação para pesquisa cartográfica. Use o identificador da região e do marcador com os IDs em `marcadores[].itens` no arquivo de checklist.

A base traz a região, a referência da mídia, as dimensões originais e a unidade `px`. Para imagens locais, a exportação calcula o SHA-256. Uma referência local identifica o recurso no projeto. A fila pode conter uma atualização com o mesmo ID de um ponto confirmado. Os estados `verificada` e `proposta` na fila ainda exigem ação do autor. Uma posição sem base disponível ou fora dos limites declarados fica de fora do inventário. A pesquisa privada permanece no projeto. Consulte a [produção de mapas](producao-de-mapas-com-ia.md).

Ao produzir checklists, consulte `conquistas[].listas` e `capitulos[].listas` para identificar o uso de cada lista. Consulte `capitulos[].passos[].itens` e `regioes[].marcadores[].itens` para localizar objetivos individuais. A cobertura de cada item vem da lista. A [orientação para produção com IA](producao-de-checklists-com-ia.md) detalha a entrega.

Use os IDs exatamente como aparecem. Em uma conquista ou lista, a ausência de `edicoes` indica todas as edições. Uma conquista sem `oculta` aparece como visível. Uma posição `legado` começa em 1 e exige conferência humana. Para obter instruções e avisos já escritos, exporte também o roteiro.

A projeção escolhe campos editoriais explícitos. Ela exclui configuração, caminhos de armazenamento, credenciais, dados da biblioteca, imagens, chaves Steam, histórico e referência original. Antes de compartilhar, confira textos livres e descrições ocultas, que podem conter informações sensíveis ou spoilers. Regenere o inventário após editar IDs ou vínculos.
