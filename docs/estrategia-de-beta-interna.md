# Casa da Platina Studio 0.16.0-beta.1 · Beta interna

## Decisão de lançamento

Para concluir a apresentação de Sekiro, use o [contexto editorial](contexto-editorial.md) e a [produção de informações com IA](producao-de-informacoes-com-ia.md). Revise o [lote de informações](importacao-de-informacoes.md), confira as imagens e o plano e visualize o rascunho na Casa da Platina. A prioridade desta beta é a autoria de guias reais.

Para a autoria de mapas, exporte o [contexto editorial](contexto-editorial.md), siga as [instruções de pesquisa](producao-de-mapas-com-ia.md) e revise o [intercâmbio de marcadores](importacao-de-marcadores.md) por região. Guarde os relatórios de pesquisa e confirme cada proposta visual. A fila acompanha o projeto 1. Para retomar uma sessão, abra o projeto salvo ou a recuperação. A contribuição exige resolver ou excluir explicitamente cada pendência.

Para produzir os checklists de Sekiro, exporte o [contexto editorial](contexto-editorial.md) atualizado e siga as [instruções de produção com IA](producao-de-checklists-com-ia.md). Revise o [lote de checklists](importacao-de-checklists.md) por edição. Guarde o relatório de pesquisa com os JSONs e retome os vínculos pendentes quando o roteiro e os marcadores estiverem disponíveis.

Na autoria de Sekiro, depois de importar as [conquistas](importacao-de-conquistas.md), exporte o [contexto editorial](contexto-editorial.md). Use o inventário para [produzir o roteiro](producao-de-roteiros-com-ia.md) e revise o [lote de capítulos e etapas](importacao-de-roteiros.md) no Studio. Guarde os JSONs e o relatório de pesquisa. Confira os vínculos e as mídias na validação antes de preparar a contribuição.

O mantenedor usará o Studio exclusivamente para produzir guias da Casa da Platina. A distribuição pública fica adiada até que o aplicativo principal chegue à versão 1.0.0. A prioridade agora é acompanhar o trabalho de autoria e corrigir os problemas que surgirem durante a produção.

As versões 1.0.0-rc.1 e 1.0.0-rc.2 registram duas rodadas de estabilização. A beta parte do fechamento da RC.2 em `9b86a10`. A recomendação de uma RC.3 pertence ao planejamento anterior. Os [resultados da RC.1](estabilizacao-rc1.md) e da [RC.2](estabilizacao-rc2.md) continuam válidos para os cenários executados.

O Studio conserva os editores de informações gerais, plataformas, edições, expansões, conquistas, preparação, roteiro, checklists, mídias, galeria, fontes, créditos e mapas. Continuam disponíveis a prévia, a validação, a comparação de revisões e a exportação formal de contribuições. O salvamento automático, a recuperação, o histórico, o desfazer e refazer e as proteções de integridade e compatibilidade permanecem ativos. A 0.11.0-beta.1 introduz a [visualização na Casa da Platina](previa.md) e corrige a [edição de parágrafos](editores.md#sobre-a-platina-e-informações-do-jogo).

O formato `.platina-studio` continua em `versaoProjeto: 1`, sem migração. A revisão do contrato oficial permanece em `b6020645d944047829c8f04c8f45bf6b5e5da891`. As revisões do guia e do mapa seguem suas próprias regras.

## Como abrir o Studio

1. No Windows x64, confira a presença do Microsoft Edge WebView2 Runtime atualizado. Se estiver ausente, instale a edição Evergreen. O Studio usa o runtime para renderizar a interface e preservar números JSON com precisão. [Instruções da Microsoft](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution)
2. Abra `src-tauri\target\release\casa-da-platina-studio.exe` com um duplo clique. Na raiz do repositório, o comando PowerShell equivalente é `& .\src-tauri\target\release\casa-da-platina-studio.exe`. Confira **Studio 0.16.0-beta.1** no rodapé.
3. Use **Criar novo guia** ou **Abrir projeto**. Para um rascunho novo, pressione Ctrl+S e escolha uma pasta de trabalho. Aguarde **Projeto salvo**. A autoria local funciona offline. A consulta de mídias remotas exige conexão e ação do autor.

O release x64 incorpora a interface e os recursos do Studio. Para outro computador com Windows x64 e WebView2 atualizado, copie o `.exe` e os projetos desejados. Node.js, pnpm, Rust e as ferramentas de compilação são necessários apenas para desenvolvimento.

O Studio **dispensa instalação, mas não é portátil**. Cada perfil do Windows mantém seus próprios dados fora da pasta do executável. Para continuar um guia em outro computador, abra a cópia do projeto pelo seletor. A lista de recentes, a recuperação e o histórico ficam no perfil de origem.

## Onde ficam os dados e como fazer backup

Pressione Win+R, cole `%LOCALAPPDATA%\com.casadaplatina.studio` e pressione Enter. Em um perfil Windows comum, esse caminho corresponde a `C:\Users\<usuário>\AppData\Local\com.casadaplatina.studio`.

| Local | Conteúdo |
| --- | --- |
| Pasta escolhida em **Salvar projeto** ou **Salvar como** | Arquivo `.platina-studio` com o rascunho e as imagens locais incorporadas. |
| `recentes.json` | Até 12 referências a projetos. |
| `visualizacao-editorial.json` | Caminho do executável da Casa da Platina escolhido para a visualização editorial. |
| `recuperacao\` | Cópias de recuperação, inclusive rascunhos ainda sem destino. |
| `historico\` | Versões anteriores vinculadas ao caminho do projeto. |
| `sessao.lock` | Trava de acesso ao perfil. |
| `EBWebView\` | Perfil, preferências e cache do WebView2. A variável `WEBVIEW2_USER_DATA_FOLDER` pode redirecionar esse perfil. |

O Studio guarda as configurações editoriais no projeto. O histórico de desfazer e refazer fica em memória durante a sessão. A variável `PLATINA_STUDIO_DADOS_DEBUG` só redireciona o armazenamento do build de depuração.

1. Salve os rascunhos, confirme a conclusão das gravações e feche o Studio.
2. Copie os arquivos `.platina-studio` para uma pasta datada em outro volume. Guarde também as fontes externas e as contribuições exportadas que precisar conservar.
3. Para preservar as recuperações e o histórico, copie também `recuperacao\`, `historico\` e `recentes.json` para o backup. O histórico retém até seis versões por caminho, 24 no total e 512 MiB. Consulte [gerenciamento de projetos](gerenciamento-de-projetos.md).
4. Para verificar o backup, abra uma cópia de trabalho do arquivo salvo e confira o conteúdo e as mídias. Se o destino tiver mudado, use **Localizar arquivo**. O histórico anterior continua associado ao caminho original.

## Versionamento e distribuição

O identificador editorial `0.16.0-beta.1` aparece nos manifestos, no bloqueio do Cargo, na interface e no relatório de exportação. A precedência SemVer é inferior à de `1.0.0-rc.2`. O Studio não possui atualizador, comparação de versões do aplicativo para abertura de projetos ou instalação gerenciada. Para trocar de versão, feche o Studio e execute o binário escolhido. O identificador de armazenamento permanece o mesmo.

O comando `pnpm exec tauri build --no-bundle` gera um executável local sem assinatura. A configuração `bundle.active: false` mantém desativada a geração de MSI e NSIS. Na 0.10.0-beta.1, o Tauri gravou `0.10.0-beta.1` nos campos textuais `FileVersion` e `ProductVersion`. Os campos numéricos do Windows usaram `0.10.0.0`, pois o quarto componente representa metadados numéricos de compilação. A compatibilidade de um futuro instalador deve ser avaliada quando houver decisão de distribuição. [Empacotamento Windows no Tauri](https://v2.tauri.app/distribute/windows-installer/)

## Como evoluir a beta

Durante a autoria, registre a versão do Studio, a operação, o resultado esperado, o observado e os passos de reprodução. Use uma cópia do projeto ou um exemplo sintético para investigar. Corrija primeiro riscos de perda ou corrupção, falhas de recuperação e problemas de segurança ou compatibilidade. Depois, priorize bugs que bloqueiam a autoria, dificuldades frequentes de uso e melhorias de produtividade. Verifique o fluxo afetado antes de adotar uma nova versão. Qualquer evolução do contrato oficial exige autorização e conferência com a Casa da Platina.

O [inventário da RC.2](matriz-rc2.md#inventário-das-combinações-restantes) e a [matriz da RC.1](matriz-de-aceitacao.md) preservam os cenários em aberto. Eles orientam a investigação durante o uso interno.

- Full HD físico e escalas de 125% e 150% do Windows, incluindo gestos de mapa e redimensionamento.
- Sessões prolongadas, fluidez, consumo de memória, gravações próximas de 128 MiB e recuperação integral.
- Falta de espaço em disco, compartilhamentos, junções, pontos de reanálise, fluxos alternativos e troca concorrente de pasta.
- Amostras históricas por versão, consulta de instaláveis, chaves JSON repetidas e precisão numérica no publicador.
- Combinações de edição, gravação, fechamento, filtros, navegação, foco, rolagem, prévia e vínculos entre regiões.
- Disponibilidade das demais URLs de mídia e conferência editorial de direitos.

## Condições para distribuição pública

Quando a Casa da Platina alcançar a versão 1.0.0, o mantenedor deverá reavaliar a estabilidade, a segurança, a compatibilidade e a usabilidade para novos colaboradores. A avaliação inclui documentação de autoria, instalação, distribuição, auditorias de dependências, testes de regressão e revisão das pendências acumuladas. A preparação de uma versão estável pública depende de aprovação explícita do mantenedor. O [roadmap](roadmap.md) segue sem data fixa para a versão 1.0.0 do Studio.
