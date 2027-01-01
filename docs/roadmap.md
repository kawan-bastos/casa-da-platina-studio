# Roadmap

| Versão | Objetivo |
| --- | --- |
| **0.1.0** | Fundação desktop, projetos locais, importação genérica, primeiros campos de edição, diagnósticos e reexportação de preservação. |
| **0.2.0** | Salvamento automático, recuperação, fechamento protegido, Salvar como, projetos recentes, histórico local e atalhos de projeto. |
| **0.3.0** | Editores de metadados, plataformas, edições, expansões e conquistas, correspondências Steam e histórico de sessão. |
| **0.4.0** | Preparação, plano de ação, capítulos, etapas, avisos, referências de mídia e consulta de vínculos. |
| **0.5.0** | Checklists, colecionáveis, cadastro em massa e aplicabilidade por edição. Implementação interna com aceitação pendente. |
| **0.6.0** | Biblioteca de mídias, galeria, imagens locais, vídeos, fontes, créditos e conferência editorial. Implementação interna com aceitação pendente. |
| **0.7.0** | Diagnósticos navegáveis, revisão e exportação publicável com relatório. Implementação interna com aceitação pendente. |
| **0.8.0** | Prévia interativa com edições, vínculos, progresso simulado e consulta de mapas. Implementação interna com aceitação pendente. |
| **0.9.0** | Editor de mapas raster, vínculos, spoilers e prévia. Implementação interna com aceitação pendente. |
| **1.0.0-rc.1** | Estabilização local, 104 testes aprovados e aceitação parcial. [Relatório](estabilizacao-rc1.md) · [Matriz](matriz-de-aceitacao.md) |
| **1.0.0-rc.2** | Estabilização local, 110 testes aprovados, seletores nativos, cortes de escrita e auditorias. [Relatório](estabilizacao-rc2.md) · [Matriz](matriz-rc2.md) |
| **0.10.0-beta.1** | Uso exclusivo pelo mantenedor na produção de guias. [Estratégia e execução](estrategia-de-beta-interna.md) |
| **0.11.0-beta.1** | [Visualização editorial na Casa da Platina](previa.md) e [edição de parágrafos sobre a platina](editores.md#sobre-a-platina-e-informações-do-jogo). |
| **0.11.1-beta.1** | Ampliação provisória dos [limites da visualização editorial](previa.md#rascunhos-e-limites) para a autoria de Sekiro. |
| **0.12.0-beta.1** | [Intercâmbio de conquistas](importacao-de-conquistas.md) em JSON e CSV, comparação por campo, seleção múltipla e edição em massa. |
| **0.13.0-beta.1** | [Intercâmbio de roteiros](importacao-de-roteiros.md), revisão de vínculos, seleção múltipla e [contexto editorial](contexto-editorial.md). |
| **0.14.0-beta.1** | [Intercâmbio de checklists](importacao-de-checklists.md), gestão de colecionáveis em massa e [produção com IA](producao-de-checklists-com-ia.md) para a autoria de Sekiro. |
| **0.15.0-beta.1** | [Intercâmbio de marcadores](importacao-de-marcadores.md), [posicionamento assistido](posicionamento-assistido.md) e contexto editorial de mapas. |
| **0.16.0-beta.1** | [Intercâmbio de informações](importacao-de-informacoes.md), preparação, galeria, fontes e créditos com revisão conjunta. |

## Limites da 0.7.0

- O [editor de checklists](checklist.md) e a [biblioteca de mídias](midias.md) foram exercitados na RC1. A consulta de vínculos também está disponível no editor de mapas.
- A preparação de imagens define o caminho do Pages e permite salvar cópias individuais. O mantenedor confere os arquivos, as permissões e a disponibilidade das URLs.
- O projeto mantém a revisão original. Para substituir um catálogo ou mapa importado, abra outro projeto com os complementos corretos. O mapa tem revisão independente.
- A validação compara o rascunho com a referência disponível. Uma referência incompleta mantém a comparação pendente. O publicador confere a base oficial anterior.
- Guias legados e pacotes instaláveis continuam em leitura. A [central de Publicação](publicacao.md) prepara uma contribuição para a ficha genérica. A disponibilidade remota e o catálogo integral dependem de conferência externa.

## Limites da 0.8.0

A [prévia interativa](previa.md) consulta os dados do projeto, incluindo imagens locais e marcadores. A cartografia em blocos fica disponível como dados de região e pontos. A RC1 verificou a navegação, a simulação e a preservação dos dados.

## Limites da 0.9.0

O [editor de mapas](mapas.md) cobre imagens raster e consulta de regiões em blocos. A cartografia importada tem proteção de imagem e dimensões. O formato interno continua em 1. A RC1 verificou os limites de renderização e a navegação em mapas extensos.

## Beta interna

Após a 0.16.0-beta.1, a prioridade é produzir guias reais com o Studio, começando por Sekiro. O mantenedor avaliará as próximas funcionalidades conforme os problemas e necessidades da autoria. O intercâmbio integrado de um guia completo fica para avaliação posterior.

A produção cartográfica usa imagens independentes por região. A avaliação da beta prioriza a precisão das bases raster, a revisão das propostas e a preservação do progresso por ID. A calibração entre mapas e a edição do terreno em blocos ficam para avaliação futura.

O uso do Studio na produção do guia de Sekiro motivou a integração com a ficha genérica do aplicativo principal. A prévia interna permanece como alternativa durante a avaliação do fluxo pelo mantenedor. A decisão sobre sua retirada fica para uma versão posterior.

As RCs registram a estabilização anterior à beta. A experiência de autoria define o ritmo das próximas versões. Priorize riscos de perda ou corrupção de projetos, segurança e compatibilidade. Use os problemas observados para orientar correções, usabilidade e produtividade editorial. Mudanças no contrato oficial exigem autorização. O [inventário da RC.2](matriz-rc2.md#inventário-das-combinações-restantes) continua aberto.

## Preparação pública

Quando a Casa da Platina atingir a versão 1.0.0, reavalie estabilidade, segurança, compatibilidade, experiência de novos colaboradores, documentação de autoria, instalação e distribuição. Repita as auditorias de dependências e os testes de regressão e revise as pendências da beta. A preparação de uma versão pública estável exige aprovação explícita do mantenedor. O Studio segue sem prazo fixo para a versão 1.0.0.
