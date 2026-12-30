# Matriz de aceitação · 1.0.0-rc.1

O acompanhamento da versão seguinte está na [matriz de resolução da RC.2](matriz-rc2.md). Os resultados abaixo pertencem à RC.1.

A linha de base é o commit 093b848. Os testes novos começam como **Pendente** quando não houve uma execução equivalente na linha de base. **Aprovado** cobre a asserção descrita, no ambiente indicado. **Reprovado** registra uma falha reproduzida. **Corrigido e aprovado** exige repetição após o ajuste. **Bloqueado** indica impedimento externo. As limitações da última coluna ainda precisam de verificação. O roteiro original das versões 0.5 a 0.9 permanece nos documentos de cada editor.

Os nomes de suítes indicam arquivos em `testes/` com sufixo `.test.mjs`. Rust indica os módulos de `src-tauri/src`. Desktop indica Tauri debug com WebView2 e seleção de caminhos injetada em uma cópia isolada. A abertura dos binários originais foi testada separadamente. As evidências locais estão em `.verificacao/rc1`. Os números de captura referem-se ao índice em [estabilização](estabilizacao-rc1.md).

| Versão | Requisito | Cenário | Tipo | Inicial | Problema | Correção | Resultado | Evidência | Limitação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0.1.0 | Inicialização e projeto novo | Abrir os dois binários e criar rascunho incompleto | Windows | Pendente | — | — | Aprovado | iniciar, 01 | Abertura no release limitada ao Início |
| 0.1.0 | Formato 1 e gravação manual | Salvar, reabrir, comparar conteúdo e recuperar versões antigas | JS, Rust, desktop | Pendente | — | — | Aprovado | projeto, arquivos, Farol | Amostras históricas de cada versão |
| 0.1.0 | Importação de ficha, catálogo e mapa | Ler entrada individual e catálogo completo, associar atlas, recusar envelope divergente | JS, desktop | Pendente | — | — | Aprovado | projeto, referencias, referencias.mjs | Diálogo nativo |
| 0.1.0 | Pacotes e leitura | Reconhecer esquema 2, legado, instalável e desconhecido, devolver o original | JS, desktop | Pendente | — | — | Aprovado | projeto, referencias, legado.png | Consulta interativa de instaláveis |
| 0.1.0 | Arquivos inválidos | Recusar JSON truncado, cabeçalho inválido e projeto incompleto | JS, Rust, desktop | Pendente | — | — | Aprovado | projeto, arquivos, erro-json.png | Entradas com chaves JSON repetidas |
| 0.1.0 | Preservação | Comparar objetos, IDs, ordem, ausência de opcionais, referências, números e campos futuros | JS, integração | Pendente | — | — | Aprovado | projeto, referencias, integracao.mjs | O publicador usa JSON.parse para números |
| 0.1.0 | Exportação de cópias | Cancelar, confirmar e comparar os JSONs originais dos dois jogos | Desktop | Reprovado | Confirmação assíncrona | e2d27c6 | Corrigido e aprovado | referencias.mjs | Seletor de pasta |
| 0.2.0 | Salvamento e indicadores | Editar, esperar 1,5 s e simular 8 s de digitação contínua | JS, desktop | Pendente | — | — | Aprovado | sessao, recovery.mjs | 8 s com relógio simulado |
| 0.2.0 | Fila e falha de escrita | Editar durante a gravação, tentar de novo, simular acesso negado e destino ausente | JS, Rust | Pendente | — | — | Aprovado | sessao, arquivos, armazenamento | Disco cheio real |
| 0.2.0 | Proteção externa e Salvar como | Editar o destino em paralelo, verificar cópia recuperável e salvar em outro caminho | Desktop, Rust | Pendente | — | — | Aprovado | recovery.mjs, armazenamento | Janela entre conferência e substituição |
| 0.2.0 | Interrupção e recuperação | Encerrar processo, reiniciar, ignorar registro inválido e temporário, recuperar seções | Desktop, Rust | Pendente | — | — | Aprovado | recovery.mjs, armazenamento | Queda física de energia |
| 0.2.0 | Fechamento e troca | Cancelar Ctrl+W, fechar após salvar e reabrir em Recentes | Desktop, JS | Pendente | — | — | Aprovado | exec.mjs, sessao | Fechamento pelo botão da janela e troca com edição pendente |
| 0.2.0 | Recentes | Mover, localizar, remover registro, limitar a 12 | Rust | Pendente | — | — | Aprovado | armazenamento | Localização pelo seletor Windows |
| 0.2.0 | Histórico local | Restaurar snapshot, preservar estado anterior, testar retenção por caminho | Rust, desktop | Pendente | — | — | Aprovado | armazenamento, confirmar.mjs | Retenção de 512 MiB em disco |
| 0.2.0 | Atalhos e sessão | Ctrl+N/O/S/Shift+S/W/Z/Y, 100 alterações e nova ramificação | Desktop, JS | Pendente | — | — | Aprovado | iniciar.mjs, recovery.mjs, sessao | Ctrl+Shift+Z |
| 0.3.0 | Metadados | Editar nome, ID, revisão, descrição, resumo, dificuldade, tempo, perdíveis e catálogo | JS, desktop | Pendente | — | — | Aprovado | editores, 02 | Destaques e coleções pela interface |
| 0.3.0 | Plataformas e edições | Sincronizar Steam, Xbox, PS4 e PS5, proteger AppID e platina, conferir cobertura | JS, desktop | Pendente | — | — | Aprovado | editores, referencias, 03 | Mudança de plataforma no desktop |
| 0.3.0 | Expansões | Criar, editar, bloquear duplicidade e exclusão vinculada | JS, desktop | Pendente | — | — | Aprovado | editores, roteiro, Farol | Edição de expansão publicada |
| 0.3.0 | Conquistas | Cadastrar, editar, duplicar, gerar IDs, associar passos, listas, ícones e capítulos | JS, desktop | Pendente | — | — | Aprovado | editores, midias, 04 | Combinações de filtros |
| 0.3.0 | Propriedades e Steam | Preservar capitalização, grau, Gamerscore, ocultas, platina e cobertura | JS, desktop | Pendente | — | — | Aprovado | editores, referencias, 04 | Correspondências sintéticas |
| 0.3.0 | Pesquisa e ordem | Filtrar 500 conquistas, validar passos em capítulos distintos, conferir ordem | JS, medição | Aprovado | Varredura repetida | 0bc552c | Corrigido e aprovado | editores, desempenho.md | Medição em memória |
| 0.4.0 | Preparação | Editar aviso, blocos, parágrafos, plano, acompanhamento e campos extras | JS, desktop | Pendente | — | — | Aprovado | roteiro, 05 | Plano completo em tela |
| 0.4.0 | Capítulos | Criar, duplicar, reorganizar, editar local, expansão e avisos, proteger publicados | JS, desktop | Pendente | — | — | Aprovado | roteiro, referencias, 06 | Arraste de capítulos |
| 0.4.0 | Etapas | Editar instruções, conferência, foto, vídeo e avisos, duplicar e transferir com regras | JS, desktop | Pendente | — | — | Aprovado | roteiro, midias, 06 | Vídeo e foto via seletor |
| 0.4.0 | Identidades e relações | Atribuir ID explícito, bloquear colisões, preservar vínculos com conquistas, itens e mapa | JS, desktop | Pendente | — | — | Aprovado | roteiro, referencias, Farol | Atribuição no guia real |
| 0.4.0 | Roteiro extenso | Pesquisar 1.200 etapas e preservar seleção ao voltar da prévia | JS, desktop | Pendente | — | — | Aprovado | roteiro, previa.mjs | Cursor durante gravação e arraste de etapas |
| 0.4.0 | Comparação legada | Trocar duas etapas sem ID e exigir revisão | JS | Pendente | Identidade ambígua | Documentada | Aprovado | publicacao | O relatório mostra duas alterações por posição |
| 0.5.0 | Listas e itens | Criar, editar, duplicar, marcar colecionáveis, salvar lista vazia, detectar IDs globais | JS, desktop | Pendente | — | — | Aprovado | checklist, 07 | Não há cobertura de todas as versões históricas |
| 0.5.0 | Cadastro em massa | Colar linhas vazias e repetidas, acentos, símbolos, 2.000 itens, desfazer e refazer | JS, desktop | Pendente | — | — | Aprovado | checklist, 07 | Cancelamento do lote pela interface |
| 0.5.0 | Ordem e pesquisa | Arrastar, cancelar com Esc, desfazer, pesquisar e conferir ordem | Desktop, JS | Pendente | — | — | Aprovado | exec.mjs, checklist | Filtros combinados e arraste de listas |
| 0.5.0 | Transferência e exclusão | Mover item livre, preservar ID, bloquear origem publicada e vínculos | JS | Pendente | — | — | Aprovado | checklist, referencias | Diálogo de transferência |
| 0.5.0 | Cobertura e referências | Conferir listas públicas e itens nos dois jogos, vincular conquista, etapa e ponto | JS, desktop | Pendente | — | — | Aprovado | checklist, referencias, Farol | Mudanças de cobertura em todas as edições |
| 0.6.0 | Biblioteca | Importar PNG, validar nomes, bytes, duplicações, miniatura, pesquisa e proteção de usos | JS, Rust, desktop | Pendente | — | — | Aprovado | midias, 08 | JPEG, WebP e AVIF válidos pelo seletor |
| 0.6.0 | Imagem corrompida | Recusar WebP com tamanho RIFF divergente no projeto e na inclusão | JS | Reprovado | Cabeçalho incompleto | 768fcc3 | Corrigido e aprovado | midias | Decodificação integral separada |
| 0.6.0 | Limites e Base64 | Testar 12 e 32 MiB, excedentes, abrir, salvar e preservar bytes | JS, desktop | Pendente | — | — | Aprovado | escala.mjs, desempenho.md | 40 megapixels só por inspeção, imagens reais de alta resolução |
| 0.6.0 | Mídias remotas | Verificar origens permitidas e URLs inválidas, observar rede na consulta dos dois guias | JS, desktop | Pendente | — | — | Aprovado | midias, referencias.mjs | Redirecionamentos e carregamento remoto explícito |
| 0.6.0 | Associações | Capa, panorama, ícones, foto, galeria, mapa e vídeo com tempos do YouTube | JS, desktop | Pendente | — | — | Aprovado | midias, roteiro, 08, 13 | Substituições em todos os editores |
| 0.6.0 | Galeria | Conferir 3, 4, 6 e 7 capturas, justificativa e repetição de URLs | JS, desktop | Reprovado | Capítulo vazio na consulta | a02d303 | Corrigido e aprovado | midias, Farol | Reordenação da galeria |
| 0.6.0 | Fontes e créditos | Registrar fonte, grupos, créditos, notas privadas e cancelar exclusão | JS, desktop | Pendente | — | — | Aprovado | midias, confirmar.mjs, 09 | Pesquisa, duplicação, filtros e ordem na tela |
| 0.6.0 | Histórico de mídias | Recuperar, restaurar, Salvar como, desfazer e preparar destinos | Rust, JS, desktop | Pendente | — | — | Aprovado | armazenamento, midias, confirmar.mjs | Mover projeto grande e apagar imagem original |
| 0.7.0 | Validação | Diagnosticar estrutura, IDs, cobertura e referências, navegar e corrigir primeiro erro | JS, desktop | Pendente | — | — | Aprovado | publicacao, 10, Farol | Navegação de todos os diagnósticos com filtro ativo |
| 0.7.0 | Revisões | Conferir compatibilidade, incremento, catálogo isolado e revisão independente do mapa | JS, integração | Pendente | — | — | Aprovado | publicacao, referencias, integracao.mjs | Variações de versões antigas |
| 0.7.0 | Conferências | Registrar 11 declarações, invalidar após edição e recuperar por desfazer | JS, desktop | Pendente | — | — | Aprovado | publicacao, confirmar.mjs, 11 | Edição de notas privadas |
| 0.7.0 | Publicação | Preparar contribuição nova e atualização, com e sem mapa, imagens locais e URLs | JS, Rust, integração | Pendente | — | — | Aprovado | publicacao, referencias, integracao.mjs | Disponibilidade das URLs |
| 0.7.0 | Privacidade e inventário | Recusar referências pendentes, temporárias e caminhos, verificar relatório e bytes | JS, desktop | Pendente | — | — | Aprovado | publicacao, contribuição Farol | Revisão humana de campos arbitrários |
| 0.7.0 | Limites de pacote | Conferir 1 MiB com caracteres multibyte, envelope e quebra de linha | JS | Pendente | — | — | Aprovado | publicacao | Fronteiras de 4 MiB do mapa e catálogo |
| 0.7.0 | Colisões e falha | Repetir exportação, impedir sobrescrita, verificar retirada do marcador após sucesso | Rust, desktop | Pendente | — | — | Aprovado | contribuicao, confirmar.mjs | Interrupção durante a escrita e falta de espaço |
| 0.7.0 | Confirmações | Cancelar e confirmar exportação, exclusão de captura, troca de imagem e vínculos | Desktop | Reprovado | Promessa aceita como autorização | e2d27c6 | Corrigido e aprovado | confirmar.mjs, confirmacao.png | Demais caminhos de confirmação |
| 0.8.0 | Prévia | Abrir guia completo, rascunho incompleto, acessar seções, retornar por Esc | JS, desktop | Reprovado | Tipagem e rótulo quebrado | a02d303, deb3993 | Corrigido e aprovado | previa, iniciar.mjs, previa.mjs | Rolagem e foco em todos os editores |
| 0.8.0 | Simulação | Marcar capítulo, conquista, item e marcador, trocar edição, reiniciar e comparar arquivo | JS, desktop | Pendente | — | — | Aprovado | previa, previa.mjs, 12 | Troca de projeto após simulação |
| 0.8.0 | Spoilers | Verificar os três modos e o capítulo de revelação | JS, desktop | Pendente | — | — | Aprovado | previa, previa.mjs | Busca de conquistas ocultas |
| 0.8.0 | Paginação e links | Ponto 4999, Meta 499, Etapa 1199, Item 1199 e retorno ao ponto | Desktop | Pendente | — | — | Aprovado | 5000-previa.png, desempenho.md | Mudança entre capítulos distantes |
| 0.8.0 | Apresentação | Consultar os dois jogos, trocar edições, conferir platina e progressos | Desktop | Pendente | — | — | Aprovado | referencias.mjs | Diferenças descritas no relatório, mídias externas bloqueadas |
| 0.9.0 | Estrutura de mapas | Criar mapa raster, região, camada, ponto, edição, duplicação e proteção de identidades | JS, desktop | Reprovado | Erro de sintaxe | a02d303 | Corrigido e aprovado | mapas, 13 | Exclusão e duplicação pela interface |
| 0.9.0 | Posicionamento | Conferir bordas, proporção, zoom, translação, frações, margens, salvar e cancelar | JS, desktop | Reprovado | Perda de foco em Reposicionar | ab1cc75 | Corrigido e aprovado | mapas, previa.mjs | Gestos, redimensionamento em movimento e escala física |
| 0.9.0 | Integração | Vincular itens, metas, capítulos, passos, destinos e spoilers, consultar diagnósticos e exportar | JS, desktop | Pendente | — | — | Aprovado | mapas, Farol | Destinos entre regiões na interface |
| 0.9.0 | Escala | Medir 150, 500, 1.000 e 5.000 pontos, conferir limites e busca | Desktop, JS | Pendente | — | — | Aprovado | desempenho.md | Fluidez e memória de longa duração |
| 0.9.0 | Atlas | Consultar quatro regiões de Elden Ring, preservar cartografia, vínculos, IDs e extras, editar raster sintético misto | JS, desktop | Pendente | — | — | Aprovado | mapas, referencias, atlas.png | Terreno em blocos em leitura por projeto |
| 0.9.0 | Navegação lateral | Visitar 12 seções em cinco tamanhos de janela | Desktop | Reprovado | Rodapé cobria a navegação | 390007b | Corrigido e aprovado | exec.mjs, 760-Mapas.png | Escala física do Windows |
| RC1 | Produção de guia | Montar Farol da Serra na interface, salvar, reabrir, corrigir diagnóstico, simular e exportar | Desktop | Pendente | — | — | Aprovado | farol-ui.mjs, confirmar.mjs | Diálogos nativos |
| RC1 | Publicador e leitores | Montar pacotes de três guias e dois mapas, comparar dados e edições | Integração | Pendente | — | — | Aprovado | integracao.mjs | Publicador em cópia local |
| RC1 | Diálogos nativos | Abrir, salvar e selecionar pastas com o seletor Windows | Windows | Bloqueado | UI Automation sem acesso | Caminhos injetados no ensaio | Bloqueado | Tentativas dialogo2 e dialogo3 | Automação indisponível |
| RC1 | Dependências | Consultar vulnerabilidades npm e Rust | Auditoria | Bloqueado | DNS e ferramenta | Conferência parcial | Bloqueado | seguranca.md | Registry indisponível e cargo-audit ausente |
| RC1 | Fidelidade e navegação no principal | Abrir as três fichas no aplicativo e seguir vínculos entre áreas | Desktop | Pendente | — | — | Aprovado | navegacao.mjs, vinculos.mjs, principal-*.png | Perfil isolado e pacotes locais, sem mídia remota |
| RC1 | Terreno avançado | Editar imagens em blocos | Escopo | Não aplicável | Modo de leitura previsto | — | Não aplicável | mapas.md | O contrato prevê consulta e preservação |

## Combinações ainda sem aceitação

| Versão | Requisito | Cenário | Tipo | Inicial | Problema | Correção | Resultado | Evidência | Limitação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0.1.0 | Compatibilidade histórica | Abrir exemplares salvos por cada versão anterior e comparar cópias | Desktop | Pendente | — | — | Pendente | Formato 1 e referências | Faltam amostras de todas as versões |
| 0.2.0 | Escrita interrompida | Interromper antes da substituição do destino e durante a gravação da recuperação | Desktop | Pendente | — | — | Pendente | recovery.mjs | Processo encerrado após gravar |
| 0.3.0 | Descoberta e filtros | Preencher destaques, coleção, restrições por edição e filtros simultâneos | Desktop | Pendente | — | — | Pendente | editores | Casos isolados na suíte |
| 0.4.0 | Edição contínua | Arrastar etapas, manter cursor e seleção durante autosave | Desktop | Pendente | — | — | Pendente | roteiro | Arraste exercitado em checklist |
| 0.5.0 | Listas extensas | Transferir itens entre coberturas e conferir busca, ordem e seleção | Desktop | Pendente | — | — | Pendente | checklist | Transferência testada no domínio |
| 0.6.0 | Decodificação | Importar JPEG, WebP e AVIF, medir imagens nos dois lados de 40 megapixels | Desktop | Pendente | — | — | Pendente | midias | Limite de pixels verificado por leitura |
| 0.7.0 | Resiliência da publicação | Interromper a contribuição, verificar marcador, permissões e falta de espaço | Desktop | Pendente | — | — | Pendente | contribuicao | Falhas de escrita isoladas |
| 0.8.0 | Conectividade | Confirmar carregamento explícito, indisponibilidade e redirecionamentos | Desktop | Pendente | — | — | Pendente | referencias.mjs | Apenas tráfego automático monitorado |
| 0.9.0 | Cartografia | Redimensionar durante arraste, testar escala física e medir fluidez | Desktop | Pendente | — | — | Pendente | desempenho.md | Dimensões emuladas |

## Roteiros de aceitação por versão

Os roteiros abaixo mantêm os casos originais e suas combinações. A tabela registra o que foi observado. Quando uma combinação do roteiro excede a evidência descrita, ela continua pendente.

- [0.5.0 · 14 cenários de checklist](checklist.md#aceitação-pendente)
- [0.6.0 · 12 cenários de mídia e fontes](midias.md#aceitação-pendente)
- [0.7.0 · 11 cenários de publicação](publicacao.md#aceitação-pendente)
- [0.8.0 · 10 cenários de prévia](previa.md#aceitação-pendente)
- [0.9.0 · 9 cenários de mapas](mapas.md#aceitação-pendente)

## Bloqueios de aprovação

O publicador, os leitores e a interface da Casa da Platina foram exercitados em cópia isolada. Faltam a verificação dos seletores Windows, a cobertura das combinações pendentes e a conferência de mídias e conexões externas. A auditoria de dependências continua parcial. A [decisão da RC](estabilizacao-rc1.md) registra os critérios e o trabalho restante.

## Verificação da 0.10.0-beta.1

Em 30/12/2026, a verificação da [beta interna](estrategia-de-beta-interna.md) partiu de `9b86a10`. As linhas acima registram a RC.1. A [matriz da RC.2](matriz-rc2.md) conserva os resultados posteriores e o inventário em aberto. Os ensaios abaixo cobrem a transição de versão.

| Verificação | Resultado |
| --- | --- |
| `pnpm verificar-tipos` e `pnpm compilar:web` | Aprovados. O build release executou a compilação web. |
| `pnpm testar` | 79 testes aprovados. |
| `pnpm testar:referencias` | 10 testes aprovados, incluindo a comparação do núcleo com os blobs oficiais. |
| `cargo check --manifest-path src-tauri/Cargo.toml --locked --offline` | Aprovado. |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked --offline armazenamento:: -- --skip retencao` | 12 testes de armazenamento aprovados e 9 filtrados. |
| `pnpm exec tauri build --no-bundle` | Release Windows x64 compilado, sem assinatura nem instalador. |
| Versão | Os cinco pontos de versionamento, o relatório sintético, os metadados textuais do Windows e o rodapé exibiram `0.10.0-beta.1`. A versão numérica do arquivo é `0.10.0.0`. |
| Abertura | Uma cópia do executável sozinha em outra pasta abriu no WebView2 159. O SHA-256 coincidiu com o release original. |
| Projeto sintético | No release, a automação criou um guia, editou a descrição, salvou, fechou e reabriu pelos diálogos nativos. O formato 1, a descrição e os bytes foram conferidos. |

O ensaio usou um perfil Windows isolado, uma pasta exclusiva para o WebView2 e um arquivo sintético em `.verificacao/beta-save`. As capturas `inicio.png` e `reaberto.png` ficam nessa pasta local. A primeira tentativa de preparar o roteiro de abertura falhou por erro de sintaxe. A execução seguinte passou. A campanha integral da RC.2 e as auditorias de dependências permanecem como evidências históricas.
