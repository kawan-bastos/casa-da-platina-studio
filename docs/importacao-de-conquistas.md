# Intercâmbio de conquistas · Versão 1

Use **Conquistas → Importar conquistas** para incluir registros em um guia aberto. O formato identifica o jogo e descreve os dados dos prêmios. A versão do intercâmbio é independente do Studio, do projeto `.platina-studio` e do contrato oficial.

[JSON Schema](contratos/conquistas-importacao.schema.json) · [Exemplo JSON](exemplos/conquistas-importacao.json) · [Exemplo CSV](exemplos/conquistas-importacao.csv) · [Produção com IA](producao-de-conquistas-com-ia.md)

## Preparar o projeto

Confira o ID em **Informações gerais**. Cadastre em **Edições** as versões que o guia cobre e em **Expansões** os conteúdos adicionais. Para os exemplos, use o jogo fictício `farol-do-vento`, as edições `steam`, `steam-classica`, `xbox` e `ps5` e a expansão `ilhas-do-norte`. Os nomes, AppIDs, endereços e chaves são sintéticos.

Para continuar um guia em andamento, exporte uma conquista existente em JSON para consultar os IDs e a configuração das edições. Se ainda não houver conquistas, copie os IDs dos editores. Use o ID do guia exatamente como aparece no projeto.

## Formato JSON

Salve em UTF-8, com até 16 MiB. O Studio aceita um objeto com uma ou mais conquistas. Use JSON válido, sem comentários, propriedades repetidas ou campos fora do contrato. Exemplo mínimo para um rascunho com uma edição cadastrada.

```json
{
  "formato": "conquistas",
  "versao": 1,
  "jogo": { "id": "farol-do-vento" },
  "conquistas": [
    { "titulo": "Primeira luz", "descricao": "Acenda o farol." }
  ]
}
```

### Cabeçalho

| Campo | Tipo e regra |
| --- | --- |
| `formato` | Obrigatório. Texto literal `conquistas`. |
| `versao` | Obrigatório. Inteiro `1`. O Studio rejeita versões desconhecidas. |
| `jogo` | Obrigatório. Objeto com `id` obrigatório e `titulo` textual opcional. O ID identifica o guia. Um título diferente gera aviso. |
| `edicoes` | Lista opcional de objetos com `id` único, `plataforma` obrigatória e `appId` opcional. Declare toda edição citada em uma conquista ou chave. |
| `fontes` | Lista opcional de objetos com `titulo`, `endereco` e `provedor` opcional. O endereço deve usar HTTPS, domínio com ponto, sem credenciais, porta personalizada ou host numérico. |
| `conquistas` | Lista obrigatória com pelo menos um objeto. A ordem das novas conquistas segue o arquivo. |

As plataformas aceitas são `steam`, `xbox` e `playstation`. Use IDs diferentes para versões da mesma família. O `appId` é um inteiro de 1 a 4.294.967.295 exclusivo de uma edição Steam. Um AppID informado preenche a integração ausente de uma edição coberta por uma conquista confirmada. A revisão bloqueia divergências com um AppID já cadastrado.

### Cada conquista

| Campo | Tipo e regra |
| --- | --- |
| `titulo` | Obrigatório. Nome oficial em texto não vazio. |
| `id` | Texto opcional. Use o ID existente para atualizar. O Studio sugere um ID a partir do título quando não há ID nem correspondência Steam. |
| `descricao` | Texto não vazio. A omissão em uma conquista nova deixa uma pendência editorial. |
| `grau` | `Bronze`, `Prata`, `Ouro` ou `Platina`. Exige cobertura PlayStation. A meta de platina da edição é configurada separadamente em **Edições**. |
| `gamerscore` | Inteiro positivo até 9.007.199.254.740.991. Exige cobertura Xbox. |
| `oculta` | Booleano `true` ou `false`. A ausência em um registro novo resulta em exibição visível com aviso. |
| `icone` | URL HTTPS de imagem aceita pela biblioteca. |
| `expansao` | ID de uma expansão cadastrada ou `null` para selecionar explicitamente o jogo base. |
| `edicoes` | Lista não vazia de IDs distintos declarados em `edicoes` no cabeçalho. Para uma nova conquista, a omissão abrange todas as edições, inclusive futuras. |
| `steam` | Objeto que associa cada ID de edição Steam à sua chave oficial. A edição precisa estar coberta pela conquista. |

Só `titulo` é obrigatório em cada conquista. A omissão de um campo opcional em uma atualização preserva o valor existente. Isso vale também para cada chave Steam ausente. Para mudar uma associação de expansão para jogo base, informe `null` ou escolha **Jogo base** na revisão. A ausência de expansão em uma conquista nova indica jogo base. Para ampliar uma atualização a todas as edições, selecione **Todas, inclusive futuras** na revisão. Use a edição individual para remover outros valores opcionais.

IDs têm até 100 caracteres, com letras minúsculas ASCII, números e hífens entre segmentos. O gerador remove acentos, converte para minúsculas e troca cada sequência de outros caracteres por um hífen. Usa `registro` quando o resultado fica vazio e acrescenta sufixos como `-2` para evitar colisões. Preserve o ID durante a vida do guia.

As chaves Steam usam até 128 letras ASCII, números, hífens ou sublinhados. Preserve a capitalização. Uma chave deve ser única dentro da edição. Edições distintas podem usar a mesma chave ou chaves diferentes para a mesma conquista. O Studio grava os pares em `ficha.edicoes[].steam.conquistas`, indexados pelo ID interno.

## Revisar antes de aplicar

1. Escolha o arquivo JSON ou CSV pelo diálogo nativo. Para colar JSON, use a área de texto e clique em **Revisar JSON**.
2. Confira o jogo, os totais e a distribuição. A contagem por plataforma considera cada conquista uma vez por família. A cobertura Steam conta pares de edição e conquista. Os totais abrangem as propostas, inclusive as que têm pendências.
3. Em **Correspondência de edições**, confira os destinos. O Studio sugere IDs iguais. Escolha explicitamente outra edição quando necessário. A associação vale para todo o lote, inclusive chaves e AppIDs. Cada origem precisa de um destino distinto. A revisão exige que o projeto já tenha as edições e expansões usadas.
4. Abra uma proposta para comparar valores e corrigir sua cobertura ou expansão. Para corrigir várias, marque as linhas, abra **Associar edições ou expansão** e use **Atualizar propostas**. A lista oferece pesquisa, filtros e páginas de 40 registros.
5. **Só novas** seleciona os registros novos válidos. **Incluir atualizações** inclui também as alterações de registros existentes. Marque ou desmarque cada linha. Duplicatas idênticas ficam fora da confirmação.
6. Em **Fontes do lote**, escolha se deseja acrescentar as referências ao grupo Conquistas da ficha. A inclusão é opcional e abrange as fontes do arquivo inteiro. Um endereço já registrado é sinalizado e preservado.
7. Confira a quantidade de novas conquistas e atualizações no botão de confirmação. O Studio aplica a seleção em uma única operação. **Cancelar** descarta a proposta. **Voltar** retorna à entrada e descarta os ajustes de revisão.
8. Abra **Conquistas**, **Roteiro**, **Checklist** e **Mapas** para completar os vínculos. Revise as chaves em **Edições** e consulte **Validação** antes da publicação.

### Identidade e conflitos

O ID interno e a chave Steam dentro da edição identificam os registros. Um título igual serve de aviso. Se uma chave localizar um registro com ID diferente do informado, confirme o uso do ID do projeto nessa proposta. Se o ID e as chaves apontarem para registros diferentes, corrija o arquivo. IDs e chaves repetidos no lote bloqueiam as linhas envolvidas.

Um jogo divergente, um AppID incompatível ou uma associação de edição ainda indefinida bloqueia o lote. Erros de uma linha impedem sua confirmação. Desmarque-a para trabalhar com as demais. Campos desconhecidos no cabeçalho impedem a leitura. Campos desconhecidos em uma conquista aparecem como erro da linha.

O Studio preserva os IDs publicados, as correspondências Steam protegidas, a abrangência das edições publicadas e os vínculos de roteiro, listas, platina e marcadores. Campos adicionais existentes permanecem no objeto. A ausência de um registro no arquivo preserva a conquista no projeto. A revisão pública segue sob controle do autor.

### Imagens e créditos

Use URLs do Pages em `https://kawan-bastos.github.io/casa-da-platina/midias/`, do host `shared.fastly.steamstatic.com` nos caminhos `/store_item_assets/steam/apps/<AppID>/` ou `/community_assets/images/apps/<AppID>/`, ou de `m.exophase.com` em `/steam/awards/` ou `/psn/awards/`. O caminho deve terminar em PNG, JPEG, JPG, WebP ou AVIF. A biblioteca verifica o endereço e protege destinos locais.

A confirmação registra a URL uma vez e associa o ícone à conquista. Consulte os usos em **Mídias**. O carregamento remoto depende de ação explícita. Confira autoria, autorização e créditos antes de redistribuir qualquer imagem.

## CSV

O CSV representa os mesmos campos com uma conquista por registro. Prefira JSON para geração e revisão de lotes com várias edições. O CSV usa células JSON para os dados estruturados, o que exige atenção ao editar em planilhas.

- Use UTF-8, com ou sem BOM, vírgula ou ponto e vírgula. O Studio exporta com BOM, vírgula e CRLF. Coloque campos com separadores, aspas ou quebras de linha entre aspas duplas. Duplique as aspas internas.
- O cabeçalho aceita as colunas abaixo em qualquer ordem, sem repetições. Preencha `formato`, `versao`, `jogo` e os metadados opcionais somente no primeiro registro. `jogo` contém o ID e `tituloJogo` contém o título.
- `edicoesProjeto` e `fontes` recebem listas JSON. `steam` recebe um objeto JSON. Em `edicoes`, separe os IDs por `|`. Use `true` ou `false` em `oculta`, dígitos decimais em `gamerscore` e `null` para indicar jogo base em `expansao`. Célula vazia equivale a campo omitido.
- O exportador prefixa com apóstrofo campos que possam iniciar fórmulas de planilha, inclusive quando há espaços ou apóstrofos antes de `=`, `+`, `-` ou `@`. O leitor remove um prefixo nessas condições. Importe as colunas como texto para preservar IDs e chaves.

```csv
formato,versao,jogo,tituloJogo,edicoesProjeto,fontes,id,titulo,descricao,grau,gamerscore,oculta,icone,expansao,edicoes,steam
```

## Exportar conquistas

Use **Exportar conquistas** e escolha todas, a seleção, os resultados dos filtros ativos, uma edição ou uma expansão. O recorte seleciona registros inteiros. O arquivo inclui o cabeçalho de edições e as fontes do grupo Conquistas. Escolha **Salvar JSON**, **Salvar CSV** ou **Copiar JSON**. Use um destino novo para evitar sobrescrita. Cada arquivo fica limitado a 16 MiB.

Resolva IDs, títulos, chaves e referências inválidas antes de exportar. Ícones locais `studio:` exigem substituição por uma URL aceita para o intercâmbio. O arquivo contém dados editoriais de conquistas e referências. Para entregar os arquivos oficiais e as mídias locais, use **Publicação → Exportar contribuição**.
