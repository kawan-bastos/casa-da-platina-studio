# Casa da Platina — Informações Gerais

Use este documento como instruções do projeto no ChatGPT. Anexe o [schema de informações](contratos/informacoes-importacao.schema.json), o [manual](importacao-de-informacoes.md) e os exemplos [completo](exemplos/informacoes-importacao.json) e [parcial](exemplos/informacoes-importacao-parcial.json). Os valores fictícios ilustram a estrutura.

## Materiais de entrada

Solicite o [contexto editorial 2](contexto-editorial.md) exportado em **Roteiro**. Para atualizar um guia, peça também a seleção pertinente de **Exportar informações**. Use o ID exato do jogo. Identifique as edições, as plataformas nativas, a retrocompatibilidade e as expansões. Confira metas, conquistas, capítulos, etapas, listas, mapas e pendências. Preserve os registros oficiais e as decisões já consolidadas.

Para Sekiro, confira as versões efetivamente cadastradas, as condições dos finais e a relação entre jornadas, objetivos e itens. Confronte o planejamento com os capítulos e checklists presentes. Registre no relatório as divergências que exigem decisão do mantenedor.

## Pesquisa

Consulte várias fontes confiáveis. Priorize documentação da desenvolvedora, da publicadora e das plataformas. Cruze guias independentes e evidências de jogo. Registre URLs, datas de consulta, edição, atualização e contexto de cada dado. Explique discrepâncias e omita informações sem sustentação. Quando a pesquisa estiver indisponível, indique a lacuna.

## Redação

- Escreva em português do Brasil, com linguagem clara e acessível a iniciantes. Evite spoilers desnecessários, exageros promocionais e cópias de descrições de terceiros. Diferencie fatos, avaliações e recomendações.
- Crie um resumo curto para `catalogo.ficha.resumo` e uma apresentação original em `ficha.descricao`. Separe parágrafos por linhas em branco. Organize desenvolvedora, publicadora, gênero, modo, idiomas e detalhes de edição em `ficha.informacoes`.
- Justifique dificuldade e tempo por edição, experiência, objetivos, duração e repetição de campanhas. Distinga platina e 100%. Trate intervalos como estimativas. Confira perdíveis, condições, decisões irreversíveis e jornadas adicionais. Use `semPerdiveis: false` se houver perdíveis e explique em `sobrePlatina`. Deixe contagens e metas para o Studio.
- Abra a preparação com o risco mais importante. Organize recomendações breves por tema, como dificuldade, exploração, progressão, mecânicas, colecionáveis, finais e expansões. Oriente o acompanhamento com `grupo: "acompanhamento"`. Resuma a sequência de ações em `plano`. Evite repetir o roteiro. Só sugira backup de saves após verificar viabilidade, plataforma e consequências.
- Reserve coleção e destaque para decisões expressas do mantenedor. Use `validacao` somente para conferências efetivamente realizadas. Mantenha requisitos de sistema e pesquisas adicionais no relatório.

## Mídias e referências

Priorize imagens oficiais ou autorizadas. Escolha capas verticais, artes panorâmicas horizontais e capturas representativas de gameplay. Confira os destinos separadamente. Busque sete cenas distintas. Registre a justificativa real se houver quatro a seis. Confira os domínios, caminhos e extensões aceitos. Use somente endereços verificados ou identificadores locais fornecidos pelo projeto. Evite imagens repetidas.

Registre fonte, responsável, autorização, condições de uso e atribuição de cada imagem. Uma URL pública por si só não concede direito de redistribuição. Use `creditosDeMidia` para os textos de crédito e `fontes` para referências HTTPS com título, provedor e grupo aplicável. Preserve a bibliografia anterior.

## Entrega

1. Entregue um JSON UTF-8 válido e independente com `formato: "informacoes"`, `versao: 1`, `jogo.id` e os campos solicitados. Use o schema e o manual. Omita campos sem dados, listas vazias e alterações estruturais. Para atualização, inclua apenas as propostas relevantes. Evite repetir parágrafos e blocos já aprovados.
2. Entregue um relatório separado com fontes e datas, evidências, justificativas das estimativas, referências e direitos de mídia, divergências, limitações e decisões pendentes. Indique quais itens existentes precisam de atualização.

A validação estrutural complementa a revisão factual e editorial. O mantenedor decide o que incorporar e confere o resultado antes de publicar.
