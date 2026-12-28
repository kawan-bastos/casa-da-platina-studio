# Casa da Platina Studio · 1.0.0-rc.1

**Decisão técnica em 28/12/2026 — aprovação pendente.** O Studio compilou, passou em 104 testes automatizados e produziu um guia que a Casa da Platina abriu em debug. Os seletores Windows, a auditoria completa de dependências e parte dos cenários de aceitação continuam em aberto. A recomendação é preparar uma RC2 após essas verificações. A decisão cabe ao mantenedor.

## Plano e revisões

A auditoria começou em `main`, limpa, no commit `093b8483c8a4f92f4377eccc5ad69a7a22f38bdb` da 0.9.0. O plano seguiu a ordem de risco. Primeiro, conferir README, arquitetura, contrato, roadmap, roteiros e suítes. Depois, registrar a linha de base, recuperar a compilação e verificar integridade e segurança. Por fim, exercitar os editores, medir o custo das operações, conferir a integração e repetir a suíte integral.

O núcleo oficial continua fixado em `b6020645d944047829c8f04c8f45bf6b5e5da891`. Os sete módulos de `src/contrato-dos-guias` e os dois auxiliares coincidem com os blobs Git após normalização de fim de linha. A Casa da Platina foi consultada em `db95ca5c66ca1177621b258c3d4fe0d2cbc1e6df`, com os mesmos arquivos de contrato. O checkout principal permaneceu limpo. A versão do Studio está em package.json, Cargo.toml, Cargo.lock, tauri.conf.json e no relatório de exportação. O projeto mantém o formato 1.

## Verificações

| Comando | Linha de base | Resultado final |
| --- | --- | --- |
| `pnpm install --frozen-lockfile --offline` | Instalação concluída com cache local | Mesmas dependências |
| `pnpm testar` | 56 de 58. Falha da galeria e erro de carregamento do módulo de mapas | 77 de 77 |
| `pnpm testar:referencias` | 9 de 9 | 10 de 10 |
| `pnpm verificar-tipos` | TS1005 em cartografia. Depois TS2339 e TS6133 na prévia | Aprovado |
| `pnpm compilar:web` | Bloqueado pelo TypeScript | Vite 7.3.8, 87 módulos, 494,51 kB de JS e 31,59 kB de CSS |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --check` | Diferenças em quatro módulos | Aprovado |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked --offline` | 15 de 15 | 17 de 17 |
| `cargo check --manifest-path src-tauri/Cargo.toml --locked --offline` | Aprovado | Aprovado |
| `cargo clippy --manifest-path src-tauri/Cargo.toml --locked --offline --all-targets -- -D warnings` | Aprovado | Aprovado |
| `pnpm exec tauri build --debug --no-bundle` | Falha em beforeBuildCommand | Compilado e aberto |
| `pnpm exec tauri build --no-bundle` | Falha em beforeBuildCommand | Compilado e aberto |

A linha de base registrou 80 aprovações e duas falhas, contando o carregamento de mapas como uma falha do executor. Os oito testes desse arquivo só executaram após o reparo. A CLI recusou `--locked` como opção direta de build. A verificação do lockfile foi feita pelos comandos Cargo. Os logs da RC estão em `.verificacao/rc1/logs`.

O total final inclui 15 testes adicionados, com zero falhas, ignorados ou cancelados. São sete de checklist, um de busca de conquistas, um de WebP, um de histórico de sessão, dois de publicação, um de referências e dois de armazenamento Rust. A suíte passou após as correções. Os ensaios interativos têm registro separado na [matriz](matriz-de-aceitacao.md).

## Problemas e correções

| Gravidade | Observação e impacto | Correção e evidência |
| --- | --- | --- |
| Crítica | O módulo de cartografia terminava sem fechar uma função. O TypeScript bloqueava a compilação e o executor não carregava os mapas. | a02d303 fechou a função. Os oito casos de mapas e os builds passaram. |
| Alta | O diálogo assíncrono do plugin era interpretado como autorização. O WebView2 registrou permissão negada e a exportação prosseguiu. | e2d27c6 usa a confirmação do Studio. A recusa preservou a galeria, a fonte, a imagem do mapa, o vínculo e a pasta de saída. |
| Alta | A prévia usava uma guarda de tipo sobre um valor já textual, produzindo `never`. Havia também um import sem uso. | a02d303 corrigiu o tipo e o import. O TypeScript e a prévia passaram. |
| Média | A validação isolada da galeria usava um capítulo sem etapas e recebia o erro do roteiro. | a02d303 fornece uma etapa válida na consulta. As regras de 3, 4, 6 e 7 imagens passaram. |
| Média | A biblioteca aceitava um WebP truncado que o Rust recusava. | 768fcc3 confere o tamanho RIFF. O teste falhou antes e passou depois. |
| Média | Em 760 × 560, a navegação lateral ficava sob o rodapé. | 390007b limita a altura e permite rolagem. As 12 seções foram acessadas em cinco configurações. |
| Média | A busca de conquistas filtrava as etapas do mesmo capítulo repetidamente. | 0bc552c reutiliza os IDs por capítulo. A mediana caiu de 44,87 para 0,71 ms no cenário maior. |
| Média | Reposicionar removia o botão focado e Esc deixava a operação ativa. | ab1cc75 dá foco ao plano. O ensaio confirmou posicionamento com Enter e cancelamento de criação e reposicionamento. |
| Baixa | O rótulo Edição quebrava dentro da palavra. | deb3993 mantém o rótulo em uma linha. A captura 12 mostra a correção. |

A formatação Rust foi normalizada em 6f8b377. A versão do pacote e a suíte de checklist foram registradas em c8b7e58. Os testes adicionais de proteção e compatibilidade estão em d3038bd. A origem histórica de cada falha não foi determinada. A classificação descreve o impacto observado.

## Aceitação por versão

- **0.1.0** — Criação, importação, leitura de legados, reabertura, cópias e envelopes foram exercitados. As fontes oficiais e os campos futuros foram comparados como objetos.
- **0.2.0** — A fila, a recuperação, o histórico, os atalhos e os conflitos de escrita passaram nos casos executados. A interrupção foi do processo depois de gravar a cópia.
- **0.3.0** — Metadados, edições, expansões, chaves Steam, conquistas e pesquisa foram verificados. O cenário extenso foi medido antes e depois do ajuste.
- **0.4.0** — Preparação, roteiro, vínculos e proteção dos passos passaram nos testes. A comparação de passos sem ID usa a posição. A troca de duas etapas pode aparecer como duas alterações. Inserções e remoções podem deslocar as correspondências seguintes.
- **0.5.0** — A suíte dedicada cobriu lotes, IDs globais, duplicação, transferência, dependências, edição e proteção após reabrir. O desktop confirmou arraste, Esc e desfazer.
- **0.6.0** — A biblioteca preservou bytes, limites e referências. Foram exercitadas galeria, fontes, créditos e preparação de destinos. A abertura de imagens dos quatro formatos pelo seletor Windows está pendente.
- **0.7.0** — Diagnósticos, incremento de revisão, inventário, conferências e exportações com e sem mapa passaram nos casos executados. A regra de primeiro problema por chamada foi verificada.
- **0.8.0** — A prévia navegou por referências, manteve a simulação por edição e preservou o arquivo. Foram exercitados os três modos de spoiler.
- **0.9.0** — A edição raster, as transformações, o atlas em leitura, os vínculos e o acesso a pontos fora da amostra foram verificados. A cartografia em blocos continua em leitura por projeto.

## Produção de Farol da Serra

O roteiro `farol-ui.mjs` criou um projeto vazio pela interface do Studio. Preencheu os metadados, cadastrou Steam e Xbox, a expansão Pico Norte e a conquista Luz com a chave sintética LuzDaSerra. Criou preparação, capítulo, passo, uma lista de colecionáveis e três itens. Importou quatro PNGs sintéticos, preparou destinos e registrou galeria, justificativa, fonte e crédito. Criou a região Serra, a camada Objetos e o ponto Lente, com spoiler e vínculos para a conquista, o passo e o item.

O ensaio provocou a ausência da descrição, seguiu o diagnóstico e corrigiu o campo. Registrou as onze conferências de teste, salvou, fechou, reabriu e simulou progresso. O arquivo permaneceu idêntico em bytes durante a simulação. O cancelamento deixou a pasta de saída vazia. A confirmação gerou a contribuição com os oito arquivos previstos. Os quatro PNGs conferem com os originais. O projeto e os JSONs foram produzidos pelos controles do Studio. As declarações e a fonte são fictícias.

O WebView2 foi controlado pelo protocolo de depuração, com entradas de teclado, ponteiro e mudanças de seleção. O acesso ao diálogo Windows por UI Automation falhou. Uma cópia isolada do Studio forneceu os caminhos pelo arquivo de seleção do ensaio. Leitura, gravação, recuperação, validação e exportação passaram pelos comandos nativos. O perfil e o diretório de dados eram exclusivos. O debug original abriu um rascunho vazio e a prévia sem edição. O release original abriu na tela inicial.

## Integração local

O publicador da Casa da Platina rodou sobre uma cópia extraída do Git. A referência de revisão apontou para o commit db95ca5. As fontes de A Short Hike e Elden Ring foram reexportadas intactas e depois com alteração de descrição e revisão 2.0.0. O publicador montou o catálogo de seis jogos, incluindo Farol da Serra, e os pacotes de guia e mapa. Os leitores conferiram as entradas, a ficha, os mapas e a aplicabilidade por edição. A Short Hike conservou 16 passos sem ID. Elden Ring conservou as quatro regiões do atlas.

A cópia debug 0.15.1 da Casa da Platina usou o identificador `com.casadaplatina.aceitacao-studio-rc1`, WebView2 e SQLite separados. Os downloads leram os pacotes locais, as consultas Steam receberam listas vazias e a política de conteúdo bloqueou imagens externas. O build da cópia usou as ferramentas do Studio e Leaflet 1.9.4 do checkout vizinho. Houve avisos de importação JSON no Witcher, tamanho do bundle e dois símbolos Rust sem uso na adaptação. A instalação offline pelo pnpm falhou ao criar o link do armazenamento. A compilação prosseguiu com as dependências locais.

A interface principal abriu os três guias, as nove edições, conquistas, roteiro e checklist. O atlas mostrou 3.019 pontos na região inicial. Em Farol da Serra, a conquista Luz levou à etapa Recolha a lente. O checklist levou ao mapa. Com spoilers ocultos o ponto ficou indisponível. Com o modo Completo, o marcador mostrou o texto, a conquista, o item e o link de retorno à etapa. O teste usou a navegação local e os leitores da revisão indicada. As imagens remotas e os blocos exigem outro ensaio.

## UX e arquitetura

A navegação percorreu as 12 seções em 1920 × 1080, 2560 × 1440, 1366 × 768, 760 × 560 e 1280 × 720 com fator 1,5. As dimensões foram emuladas no WebView2. A escala física do Windows ficou pendente. Foram conferidos painel de validação, estados vazios, mensagens de erro, atalhos, seleção, rolagem, arraste, confirmações e foco do mapa. A prévia não apresentou excesso horizontal nos cinco tamanhos. A identidade grafite, azul-petróleo e ciano foi preservada.

Na comparação em 1920 × 1080, as duas fichas apresentaram as mesmas abas, capítulo, etapa e referências. A Casa da Platina usa títulos maiores, seletor de plataforma no guia, grupos recolhíveis para colecionáveis e locais e progresso no rodapé. O Studio usa seletor na barra da simulação, progresso no topo e links diretos. São diferenças de apresentação. O atlas em blocos é consultável no Studio. A disponibilidade de imagens externas ficou fora da avaliação visual.

A arquitetura combina React, sessão observável, objetos brutos, validadores oficiais e comandos Rust. `app.tsx` concentra transições, atalhos, arquivos e diálogos. `edicao.tsx` coordena o estado dos editores e diagnósticos. A inspeção encontrou repetição de verificações de mídia entre Rust e TypeScript e varreduras redundantes em conquistas. A correção foi localizada. Os testes de tipos e Clippy passaram. A auditoria de dependências não utilizadas e a medição de recursos em sessões prolongadas continuam pendentes.

## Evidências locais

A pasta `.verificacao/rc1` reúne 64 capturas reais, logs, roteiros de ensaio, projeto e contribuição do Farol da Serra. Os artefatos de execução ficam fora do Git. Os scripts em `ensaios` documentam os experimentos e usam os caminhos locais de `.verificacao`. A cópia instrumentalizada não deve substituir o binário do Studio.

| Captura | Área | Captura | Área |
| --- | --- | --- | --- |
| 01-inicio | Início | 08-midias | Biblioteca |
| 02-geral | Informações gerais | 09-fontes | Fontes e créditos |
| 03-plataformas | Plataformas e edições | 10-validacao | Diagnóstico de descrição |
| 04-conquistas | Conquistas | 11-publicacao | Central de publicação |
| 05-preparacao | Antes de começar | 12-previa | Simulação |
| 06-roteiro | Roteiro | 13-mapas | Editor raster |
| 07-checklist | Checklist | principal-lente-completo | Vínculos no aplicativo principal |

Os binários locais estão em `src-tauri/target/debug/casa-da-platina-studio.exe` e `src-tauri/target/release/casa-da-platina-studio.exe`. A compilação usou `--no-bundle`. O [README](../README.md) contém os comandos para Windows.

## Critérios de aprovação

Compilação, suítes, contrato, integridade das referências, cenário sintético de produção e integração local passaram nos ambientes descritos. A aprovação integral exige o ensaio dos seletores reais, auditoria das dependências, cobertura das combinações pendentes de edição e navegação, mídias de alta resolução, interrupção durante escrita e verificação das condições de armazenamento e conectividade. A [matriz](matriz-de-aceitacao.md), a [auditoria de segurança](seguranca.md) e as [medições](desempenho.md) detalham os limites. A decisão de distribuição permanece reservada ao mantenedor.
