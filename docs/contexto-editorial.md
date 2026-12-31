# Contexto editorial

Em **Roteiro → Exportar contexto editorial**, salve `contexto-editorial.json` ou copie o JSON. Entregue o inventário à ferramenta de pesquisa junto com o [contrato do roteiro](contratos/roteiros-importacao.schema.json) ou o [contrato de checklist](contratos/checklists-importacao.schema.json). O Studio identifica o inventário por `formato: "contexto-editorial"` e `versao: 1`. Para importar, produza o arquivo específico de cada seção.

Consulte o [schema do inventário](contratos/contexto-editorial.schema.json) e o [exemplo fictício](exemplos/contexto-editorial.json). As coleções aparecem mesmo quando vazias. O Studio inclui os campos disponíveis no rascunho.

| Campo | Conteúdo |
| --- | --- |
| `jogo` | ID e título do catálogo, quando disponível |
| `edicoes` | ID, rótulo, plataforma e ID da platina |
| `expansoes` | ID e título |
| `conquistas` | ID, título, descrição, estado oculto, grau, Gamerscore, edições, expansão, capítulo, passos e listas |
| `capitulos` | ID ou posição legada, título, local, expansão, listas e passos com identidade, título, localização e itens |
| `listas` | ID, título, edições, indicação de colecionáveis e itens com ID e texto |
| `regioes` | Identificador, título e marcadores com identificador, título, expansão, vínculos de roteiro, conquistas, itens, destinos e capítulo de revelação |

O marcador pode incluir `guia` com capítulo, passo numérico, listas e itens de mapas avançados. A extensão opcional mantém a versão 1 e permite ler inventários anteriores. Use esses dados para conferir associações de leitura. Para um vínculo editável, use o identificador da região e do marcador com os IDs em `marcadores[].itens` no arquivo de checklist.

Ao produzir checklists, consulte `conquistas[].listas` e `capitulos[].listas` para identificar o uso de cada lista. Consulte `capitulos[].passos[].itens` e `regioes[].marcadores[].itens` para localizar objetivos individuais. A cobertura de cada item vem da lista. A [orientação para produção com IA](producao-de-checklists-com-ia.md) detalha a entrega.

Use os IDs exatamente como aparecem. Em uma conquista ou lista, a ausência de `edicoes` indica todas as edições. Uma conquista sem `oculta` aparece como visível. Uma posição `legado` começa em 1 e exige conferência humana. Para obter instruções e avisos já escritos, exporte também o roteiro.

A projeção escolhe campos editoriais explícitos. Ela exclui configuração, caminhos de armazenamento, credenciais, dados da biblioteca, imagens, chaves Steam, histórico e referência original. Antes de compartilhar, confira textos livres e descrições ocultas, que podem conter informações sensíveis ou spoilers. Regenere o inventário após editar IDs ou vínculos.
