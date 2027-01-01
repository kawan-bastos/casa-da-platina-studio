# Histórico de versões

## 0.16.0-beta.1 · Beta interna

- [Intercâmbio de informações 1](importacao-de-informacoes.md) por arquivo ou colagem, com revisão por campo, grupo, bloco, captura e fonte. Exportação seletiva para JSON ou área de transferência.
- Uma operação de histórico reúne catálogo, ficha, preparação e referências. Coleção e destaque exigem seleção individual. A galeria preserva as cenas ausentes da seleção e a biblioteca conserva os arquivos locais.
- [Schema](contratos/informacoes-importacao.schema.json), exemplos [completo](exemplos/informacoes-importacao.json) e [parcial](exemplos/informacoes-importacao-parcial.json) e [instruções de produção com IA](producao-de-informacoes-com-ia.md). O contexto editorial 2 e o projeto 1 continuam compatíveis.

## 0.15.0-beta.1 · Beta interna

- [Intercâmbio de marcadores](importacao-de-marcadores.md) em JSON versão 1 por arquivo ou colagem. Revisão de identidades, camadas, vínculos, fontes e correspondência da imagem base. Exportação por seleção, região, camada e estado.
- [Fila editorial e posicionamento assistido](posicionamento-assistido.md) com propostas visuais, evidências e confirmação por ponto. A extensão opcional do projeto 1 reserva IDs e acompanha o histórico e a recuperação.
- Validação e publicação sinalizam pendências e registram exclusões explícitas. O contrato oficial de mapa continua no formato 2.
- [Contexto editorial 2](contexto-editorial.md) com imagens, dimensões, posições e pendências. [Instruções de produção cartográfica](producao-de-mapas-com-ia.md) para o projeto Casa da Platina — Mapas.

## 0.14.0-beta.1 · Beta interna

- [Importação de checklists](importacao-de-checklists.md) em JSON por arquivo ou colagem. A revisão compara valores, sinaliza conflitos e permite ajustar cobertura, posição, fontes e destinos.
- Uma confirmação reúne listas, itens e vínculos com conquistas, capítulos, etapas e marcadores em uma operação reversível. O Studio protege IDs, cobertura publicada e referências existentes.
- Seleção múltipla, marcação de colecionáveis em massa e exportação para arquivo ou área de transferência com filtros de edição e expansão.
- [Contexto editorial](contexto-editorial.md) com vínculos de mapas avançados e [orientação para produção com IA](producao-de-checklists-com-ia.md). O projeto local usa o formato 1.

## 0.13.0-beta.1 · Beta interna

- [Roteiro](importacao-de-roteiros.md) em JSON versão 1 por arquivo ou colagem. Revisão de diferenças, correspondências, posições, referências, fontes e mídias.
- Inserção de capítulos e etapas, atualizações parciais e vínculos nas conquistas e no mapa em uma ação reversível.
- Seleção múltipla, preenchimento de avisos e exportação total ou parcial para arquivo ou área de transferência.
- [Contexto editorial](contexto-editorial.md) para produção externa e [orientações de pesquisa e redação](producao-de-roteiros-com-ia.md). Projeto interno na versão 1.

## 0.12.0-beta.1 · Beta interna

- **Importar conquistas** lê JSON, inclusive por colagem, e CSV UTF-8. A revisão mostra distribuição, pendências, conflitos de identidade e diferenças entre registros.
- A correspondência por edição permite corrigir a cobertura e associar expansões. O Studio conserva os IDs, vínculos e chaves publicados e registra ícones por URL. A inclusão das fontes é opcional.
- **Exportar conquistas** oferece JSON, CSV e cópia do JSON por seleção, filtros, edição, expansão ou projeto inteiro.
- A seleção múltipla permite editar edições, expansão, visibilidade, grau e Gamerscore. Cada lote confirmado entra no histórico da sessão como uma única alteração.
- Publicados o [contrato de intercâmbio 1](importacao-de-conquistas.md), o [schema](contratos/conquistas-importacao.schema.json), os exemplos e as [orientações para produção com IA](producao-de-conquistas-com-ia.md). O projeto continua no formato 1.

## 0.11.1-beta.1 · Beta interna

- Ampliados provisoriamente os limites da [visualização editorial](previa.md) após o conjunto de PNGs do guia de Sekiro atingir o teto anterior. A preparação admite 16 MiB por PNG e 64 MiB no conjunto. O pedido UTF-8 com Base64 admite 96 MiB.
- O Studio prioriza o diagnóstico da Casa da Platina quando o processo encerra a leitura durante o envio. A resposta com os limites anteriores orienta a seleção do executável atualizado em **Trocar executável**.
- O protocolo editorial continua na versão 1. A biblioteca mantém 12 MiB por imagem e 32 MiB no total. A conversão ocorre em memória e preserva os originais e as coordenadas dos mapas.

## 0.11.0-beta.1 · Beta interna

- **Visualizar na Casa da Platina** envia o rascunho em memória pelo protocolo editorial 1. O Studio guarda o executável escolhido após a primeira abertura e mantém a [prévia interna](previa.md) disponível.
- A visualização usa as imagens da biblioteca local, converte JPEG, WebP e AVIF em PNG e preserva as referências HTTPS permitidas. Cada clique abre uma nova instância com o conteúdo atual.
- O [editor de informações gerais](editores.md) mostra os parágrafos vazios, oferece uma ação única de adição e permite ordenar e remover cada entrada.
- A versão do Studio passa a 0.11.0-beta.1 nos manifestos, no Cargo.lock, na interface e no relatório de contribuição. O formato de projeto 1 e a revisão do contrato oficial continuam em uso.

## 0.10.0-beta.1 · 30/12/2026

- Adoção da [beta interna](estrategia-de-beta-interna.md) para produção de guias pelo mantenedor. A preparação pública depende da versão 1.0.0 da Casa da Platina e de aprovação explícita.
- Atualização da versão no pacote JavaScript, no Cargo, no Tauri, na interface e nos relatórios de contribuição.
- Preservação das funcionalidades da RC.2, do formato de projeto 1, do contrato oficial e dos testes. Execução direta pelo release Windows x64, sem instalador.
- Registro das [verificações da beta](matriz-de-aceitacao.md#verificação-da-0100-beta1) e manutenção das [pendências técnicas](matriz-rc2.md#inventário-das-combinações-restantes).

## Histórico anterior

- **1.0.0-rc.2** · 110 testes aprovados, seletores nativos, interrupções de escrita, integração e auditorias. [Relatório](estabilizacao-rc2.md) · [Matriz](matriz-rc2.md)
- **1.0.0-rc.1** · 104 testes aprovados e primeira rodada de estabilização. [Relatório](estabilizacao-rc1.md) · [Matriz](matriz-de-aceitacao.md)
- **0.1.0 a 0.9.0** · O [roadmap](roadmap.md) registra as entregas de cada versão.
