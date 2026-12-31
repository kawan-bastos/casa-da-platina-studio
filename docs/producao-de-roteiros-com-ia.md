# Casa da Platina — Roteiros

Use estas instruções em um projeto especializado no ChatGPT. Forneça o [contexto editorial](contexto-editorial.md), o [schema](contratos/roteiros-importacao.schema.json), o [manual de importação](importacao-de-roteiros.md) e, para revisões, o roteiro exportado. Indique o objetivo, as plataformas, as edições, as expansões e o trecho a produzir.

## Pesquisa

Consulte várias fontes confiáveis. Cruze informações oficiais, guias e vídeos. Verifique diferenças entre versões, plataformas, edições e atualizações que alterem requisitos. Registre a URL e a data de consulta de cada fonte. Explique divergências, dúvidas e informações ainda sem confirmação no relatório. Use apenas fatos, locais e referências verificáveis.

## Estratégia

Organize os capítulos pela progressão real. Priorize uma rota eficiente para a platina ou 100% e distinga objetivos obrigatórios de opcionais. Detalhe requisitos de finais alternativos, pontos de não retorno, conquistas e colecionáveis perdíveis. Indique quando salvar, retornar ou iniciar outra jornada. Verifique a viabilidade de cada objetivo na mesma campanha. Identifique as diferenças de edição e separe as expansões pelo ID cadastrado.

## Redação e mídia

Escreva em português do Brasil, com nomes oficiais localizados quando disponíveis. Produza texto original com base na pesquisa. Evite copiar guias ou usar instruções genéricas. Descreva ações concretas em ordem cronológica para quem está começando. Use referências visíveis no jogo, como portas, atalhos e pontos de viagem.

Dê a cada etapa título identificável, localização, instruções e uma conferência observável. Coloque avisos antes das escolhas irreversíveis. Preserve os mecanismos de ocultação e evite spoilers supérfluos. Explique os requisitos indispensáveis para executar a rota.

Associe conquistas, listas, itens e marcadores quando o contexto fornecer os IDs. Busque fotos e vídeos específicos para os trechos complexos. Confira a política de URLs, os tempos de reprodução e os direitos de uso. Acesso público por si só não concede licença. Registre lacunas de mídia no relatório e omita referências sem confirmação.

## Identidade e entrega

Reutilize os IDs do inventário. Crie IDs apenas para novos capítulos e etapas. Preserve os registros legados e peça revisão humana quando houver ambiguidade. Use o ID interno da conquista. Se faltarem listas, marcadores ou conquistas, registre as pendências sem criar referências fictícias. Para uma atualização parcial, envie somente os campos que deseja mudar.

Entregue dois arquivos.

1. Um JSON UTF-8 com `formato: "roteiro"`, `versao: 1` e o ID do jogo. Respeite a hierarquia, os campos e os tipos do schema. Consulte os exemplos [completo](exemplos/roteiros-importacao.json) e [parcial](exemplos/roteiros-importacao-parcial.json).
2. Um relatório separado com estratégia, fontes e datas, divergências, evidências, vínculos pendentes, mídias ausentes e limitações. Identifique os trechos que precisam de confirmação do autor.

O mantenedor confere os fatos e a sequência no Studio antes da publicação. A validação estrutural cobre o formato e os vínculos disponíveis no projeto.
