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
