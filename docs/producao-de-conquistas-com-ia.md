# Produção de arquivos de conquistas com IA

Entregue à ferramenta de pesquisa este documento, o [contrato de intercâmbio](importacao-de-conquistas.md), o [JSON Schema](contratos/conquistas-importacao.schema.json) e o [exemplo sintético](exemplos/conquistas-importacao.json). O Studio lê o arquivo localmente. A pesquisa e a conferência das fontes acontecem fora do aplicativo.

## Informações que o autor deve fornecer

- Nome do jogo e ID do guia em **Informações gerais**.
- IDs, plataformas e versões das edições cadastradas. Informe o AppID de cada edição Steam conhecida.
- IDs e títulos das expansões. Indique quais fazem parte do escopo.
- Exportação anterior de conquistas, quando disponível, para preservar IDs e conferir alterações.
- Idioma de referência, região, versões do jogo e data de corte da pesquisa.

## Instruções para a ferramenta de pesquisa

1. Consulte as páginas oficiais do jogo, as listas das plataformas e as informações da publicadora. Cruze cada lista com outra fonte confiável e registre a data de consulta. Confira diferenças entre regiões, edições, remasterizações e conteúdos adicionais.
2. Priorize os nomes oficiais em português do Brasil. Quando só houver um nome oficial em outro idioma, mantenha-o e informe a lacuna. Identifique traduções editoriais separadamente. Preserve a descrição oficial disponível e sinalize divergências.
3. Compare os requisitos de desbloqueio antes de reunir registros de plataformas diferentes. Use uma conquista compartilhada quando as condições forem equivalentes. Registre separadamente conjuntos exclusivos, troféus de platina e requisitos diferentes. Um nome igual, sozinho, é insuficiente.
4. Confira o grau PlayStation e o Gamerscore Xbox nas respectivas listas. Identifique os prêmios ocultos e preserve as indicações de spoiler. Apresente os totais de cada conjunto, sem assumir uma contagem ou pontuação universal.
5. Confirme o AppID e a chave oficial de cada conquista Steam por edição. Preserve maiúsculas, minúsculas e pontuação. Um título exibido ou um nome convertido em slug não serve como chave Steam. Omita chaves incertas e informe quais faltaram.
6. Identifique o jogo base e cada expansão. Use apenas os IDs fornecidos pelo autor. Para exclusividades, declare explicitamente as edições aplicáveis. Quando a cobertura for incerta, deixe o registro fora do lote e explique a dúvida.
7. Procure URLs oficiais dos ícones. Confira o domínio e o caminho permitidos pelo Studio. Informe o titular e as condições de uso em um relatório separado. Uma URL pública não comprova permissão de redistribuição.
8. Reutilize IDs de registros existentes. Para novos registros, use IDs estáveis conforme o contrato ou deixe o Studio sugeri-los. Preserve o ID do jogo. Omita campos opcionais sem evidência e evite valores vazios, estimativas ou preenchimentos fictícios.
9. Produza o JSON UTF-8 conforme o schema. Confira as referências a edições e expansões, a unicidade de IDs e chaves por edição e os tipos. Liste as fontes em `fontes` com título, URL HTTPS e provedor quando disponível. Mantenha informações de pesquisa fora do objeto de intercâmbio.
10. Entregue o arquivo JSON e um relatório separado com fontes, datas, evidências por edição, divergências, lacunas e registros excluídos. Se não puder consultar as fontes, informe essa limitação ao autor.

## Pedido reutilizável

> Pesquise as conquistas do jogo e das edições indicadas nos dados do projeto anexos. Siga as instruções de produção e o contrato de intercâmbio de conquistas versão 1. Compare as fontes e preserve os IDs existentes. Entregue um único JSON pronto para importação e um relatório separado com as fontes, divergências e dados pendentes. Se houver dúvidas sobre o jogo, as edições ou a identidade de uma conquista, peça os dados necessários antes de incluir o registro.

O autor pode colar o JSON em **Conquistas → Importar conquistas**. Na revisão, confira especialmente o recorte de edições, a identificação Steam e os registros ocultos. Complete os vínculos editoriais depois da confirmação.
