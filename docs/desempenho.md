# Desempenho da 1.0.0-rc.1

Ensaios locais em Windows NT 10.0.26300, AMD Ryzen 7 5700, 16 processadores lógicos, Node 26.15.1, Rust 1.100.1 e WebView2 159. A consulta CIM ao total de RAM falhou. Os dados são sintéticos. Os resultados dependem da máquina, do cache do sistema e do perfil de execução.

## Operações editoriais

O ensaio local `.verificacao/escala.mjs` usa `performance.now()`, três execuções consecutivas por operação e a mediana em milissegundos. A abertura inclui leitura síncrona do arquivo, análise e validação do projeto. A importação inclui a serialização da ficha e sua leitura. Exportar prepara a contribuição em memória. O tempo de criação de um rascunho vazio foi 0,03 ms. Os registros completos estão em `.verificacao/medicao.log` e `.verificacao/medicao-final.log`.

| Marcadores | Conquistas | Etapas | Itens | Projeto em bytes | Abrir | Importar | Serializar | Diagnosticar | Exportar |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 150 | 10 | 10 | 40 | 335.306 | 3,00 | 0,14 | 0,44 | 3,53 | 3,31 |
| 500 | 100 | 100 | 400 | 423.468 | 4,95 | 0,85 | 0,75 | 13,60 | 10,60 |
| 1.000 | 250 | 250 | 1.000 | 559.550 | 8,80 | 2,74 | 1,36 | 23,31 | 19,00 |
| 5.000 | 500 | 1.200 | 2.000 | 1.354.682 | 32,88 | 6,75 | 4,37 | 69,14 | 71,64 |

No projeto maior, a busca de roteiro levou 2,41 ms. Indexar o checklist e filtrar os textos levou 1,98 ms. Indexar o mapa levou 1,36 ms e projetar a prévia, 4,78 ms. A busca de conquistas repetia a leitura das etapas do mesmo capítulo para cada registro. O índice por capítulo, descartado no fim da consulta, reduziu a mediana de 44,87 para 0,71 ms. A maior parte do custo restante está na validação e na preparação da contribuição.

## Interface e gravação

O ensaio desktop usou a aplicação Tauri de teste com seleção de caminhos automatizada. A latência inclui o transporte pelo protocolo de depuração do WebView2, esperas do roteiro e a observação do resultado. Em uma execução, a abertura levou 115, 96, 95 e 378 ms nos quatro projetos acima. A abertura de Mapas até o primeiro ponto levou 120, 92, 94 e 109 ms. A ação de zoom levou 77–79 ms, incluindo 70 ms de espera fixa. Esses números medem o fluxo observado e têm resolução insuficiente para inferir quadros por segundo.

O editor exibiu 150, 500, 500 e 500 pontos. A prévia exibiu 150 em cada ensaio. A busca por Ponto 4999 chegou à Meta 499, à Etapa 1199 na página 1161–1200, ao Item 1199 e de volta ao ponto. A seleção fora da amostra pode acrescentar um marcador. As contagens foram feitas separadamente na imagem do editor e na do diálogo.

A inicialização do processo até a tela inicial levou 6,75 s na primeira execução observada, com várias aberturas seguintes entre 0,48 e 0,82 s. A recuperação de rascunho foi observada após 1.498 ms de espera desde o fim da ação de digitação. O ensaio de digitação contínua até 8 s usa relógio simulado em `testes/sessao.test.mjs`.

## Biblioteca e histórico

Três PNGs sintéticos de 12, 12 e 8 MiB, com blocos auxiliares para controlar o tamanho, preencheram a biblioteca. O Studio recusou uma imagem de 12 MiB + 1 byte e uma quarta imagem acima do total. O projeto de 44.742.207 bytes abriu em 149,01 ms no Node e em 1,96 s no desktop. A gravação manual com recuperação e snapshot levou 2,85 s no desktop. Um snapshot ocupou 44.742.393 bytes. Os registros completos multiplicam o uso de disco a cada versão retida.

Após coleta explícita no Node, 100 alterações de texto levaram 0,32 ms em conjunto. O heap usado permaneceu em 96 MiB e o RSS em 296 MiB na precisão registrada. O histórico compartilhou os dados das imagens nesse ensaio. Alterações que substituem imagens podem manter buffers diferentes. O heap do WebView2 medido após abrir a biblioteca estava em 47 MiB e em 31 MiB após navegar para Mídias. Essas leituras excluem o processo Rust, GPU e outros processos do navegador.

Um arquivo de 127 MiB com preenchimento em campo extra abriu em 291,24 ms no Node e 5,82 s no desktop. A amostra do Node registrou 727 MiB de RSS e a do WebView2, 259 MiB de heap. O arquivo sintético foi usado para abertura. Faltam medições de gravações concorrentes perto de 128 MiB, decodificação de imagens de alta resolução, tempo de recuperação integral, consumo do conjunto de processos e liberação de recursos após ciclos longos. O limite de 40 megapixels é aplicado depois da decodificação. A latência de IPC e a retenção de texto completo no Rust merecem acompanhamento antes de alterar o armazenamento.

## RC.2 · 29/12/2026

Mesmo cenário sintético e três amostras por operação do ensaio anterior. O roteiro `.verificacao/rc2-escala.mjs` usa Node 26.15.1, `performance.now()` e coleta explícita nos ensaios de biblioteca. Medianas em milissegundos. A exportação aqui prepara dados em memória.

| Pontos | Bytes | Abrir | Serializar | Buscar conquistas | Roteiro | Mapa | Prévia | Diagnóstico | Exportar | RSS MiB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 150 | 335.306 | 4,18 | 0,53 | 0,10 | 0,10 | 0,19 | 0,45 | 7,31 | 5,45 | 76 |
| 500 | 423.468 | 4,49 | 0,79 | 0,27 | 0,23 | 0,41 | 1,31 | 14,35 | 13,64 | 88 |
| 1.000 | 559.550 | 13,29 | 1,79 | 0,82 | 0,67 | 1,26 | 2,24 | 23,86 | 29,02 | 112 |
| 5.000 | 1.354.682 | 32,74 | 4,75 | 1,12 | 3,83 | 2,36 | 7,36 | 97,01 | 85,05 | 179 |

A pesquisa com 500 conquistas e 1.200 etapas variou de 0,71 ms na RC.1 para 1,12 ms na RC.2. A mediana anterior à otimização era 44,87 ms. O maior custo observado continua em diagnóstico e preparação da contribuição. A variação entre execuções não permite atribuir causa. O arquivo de 127 MiB abriu em 318,42 ms no Node, com 730 MiB de RSS. A biblioteca de 32 MiB gerou 44.742.207 bytes. A leitura mediana foi de 124,84 ms, serialização de 34,30 ms e 100 edições de sessão em 0,51 ms.

No desktop, a abertura de 5.000 pontos pelo seletor levou 2,63 s. O salvamento automático até o indicador de conclusão levou 2,18 s, incluindo a espera programada. A recuperação de rascunho levou 1,51 s. Dez ciclos de mapa, zoom, roteiro e prévia elevaram a soma dos conjuntos de trabalho de 461 para 681 MiB. Após coleta explícita, a amostra foi de 483 MiB. O heap JS terminou em 6 MiB. O total inclui páginas compartilhadas entre processos.

O PNG de 40 MP tinha 3.550.105 bytes. Do clique à miniatura foram 2,38 s, incluindo o diálogo Win32 e a automação. A soma dos conjuntos de trabalho do Studio e do WebView2 atingiu 700 MiB na amostra de seis processos, após importações de 320, 1920 e 7999 pixels de largura. A amostra final foi de 682 MiB. O projeto com a imagem de 40 MP e outras mídias recuperou a edição em 1,32 s, incluindo o reinício e a abertura do editor. A falha de escrita em destino somente leitura foi observada em 2,70 s após a edição. Consulte o log `grande-2`. O ensaio mede o fluxo completo, sem isolar tempo de decodificação ou pico instantâneo. Logs em `.verificacao/rc2/logs` com nomes `desempenho`, `midias-4`, `pontos-final` e `recuperacao-2`.
