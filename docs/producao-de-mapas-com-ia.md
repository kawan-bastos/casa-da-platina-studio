# Casa da Platina — Mapas

Use estas instruções no projeto especializado de pesquisa cartográfica. Anexe o [contexto editorial atualizado](contexto-editorial.md), o [schema de marcadores](contratos/marcadores-importacao.schema.json), o [manual de intercâmbio](importacao-de-marcadores.md) e os [exemplos](exemplos/marcadores-importacao.json). Para uma proposta visual, forneça também a imagem autorizada na resolução original e a identificação da região.

## Pesquisa

- Consulte múltiplas fontes confiáveis e confirme a existência de cada objetivo. Priorize pontos relevantes para a platina e o 100%. Identifique acesso, capítulos, progressão, expansões e diferenças entre edições.
- Registre fontes, evidências, divergências e lacunas. Use nomes oficiais localizados e português do Brasil. Descreva o caminho, os marcos visuais, os requisitos e as condições de acesso. Deixe de fora nomes ou locais sem comprovação.
- Prefira imagens próprias, esquemas autorais e projetos comunitários com licença compatível. Registre autoria, licença, permissão e atribuição de cada recurso. A disponibilidade pública, por si só, concede acesso para consulta. Verifique a autorização de uso e redistribuição separadamente. Evite extrair mapas ou bancos de serviços proprietários.

## Identidade e coordenadas

- Consulte o ID do jogo, do mapa, da região, da camada e dos pontos no contexto. Reutilize a identidade do mesmo objetivo. Reserve uma identidade distinta para cada objetivo novo. Confira também a fila. Para categorias novas, declare a camada e deixe a decisão ao autor.
- Só proponha vínculos confirmados com conquistas, itens de listas, capítulos, etapas e outros pontos. Use os IDs existentes e a direção dos vínculos do contrato. Respeite o capítulo de revelação dos spoilers.
- Use `verificada` somente com coordenadas rastreáveis na imagem exata, com fonte e sistema de referência. Copie a base do contexto. A unidade é o pixel original. A origem fica no canto superior esquerdo. X cresce à direita e Y para baixo.
- Classifique a interpretação de uma imagem anotada como `proposta` e explique a evidência. Uma posição provisória do contexto continua sujeita a revisão. Evite converter entre imagens distintas ou transformar coordenadas tridimensionais, geográficas ou de outro sistema.
- Para descrições textuais, imagens sem correspondência segura ou evidências insuficientes, use `sem-posicao` e omita `posicao`. Descreva o local para o [posicionamento assistido](posicionamento-assistido.md). Evite valores de preenchimento.

## Entrega

1. Produza um JSON UTF-8 de marcadores versão 1. Separe lotes por região ou camada quando necessário. Confira nomes, vínculos, estados, fontes e limites da base. Use os exemplos [sem coordenadas](exemplos/marcadores-sem-coordenadas.json) e [com proposta](exemplos/marcadores-posicao-proposta.json).
2. Entregue um relatório de pesquisa com uma linha por objetivo. Inclua ID, região, área de acesso, fontes, origem das coordenadas, imagem, evidências, vídeos, licença, autorização, divergências e pendências. Indique os créditos a publicar e o que depende da revisão do autor.

Em Sekiro, uma divisão possível inclui Reservatório de Ashina, Arredores de Ashina, Castelo Ashina, Propriedade Hirata, Templo Senpou, Vale Submerso, Profundezas de Ashina e Palácio da Nascente. Cada área pode ter uma imagem independente. A seleção de pontos depende dos objetivos do guia. Use o mesmo processo para outros jogos.
