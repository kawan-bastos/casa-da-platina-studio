# Intercâmbio de marcadores

Em **Mapas**, crie o mapa do jogo ou importe a fonte anunciada no catálogo. Prepare as regiões e as imagens no [editor de mapas](mapas.md). Use **Importar marcadores** para abrir um arquivo ou colar o JSON UTF-8. O limite é de 16 MiB por arquivo. Divida lotes grandes por região ou camada.

Consulte o [schema](contratos/marcadores-importacao.schema.json) e os exemplos fictícios [misto](exemplos/marcadores-importacao.json), [sem coordenadas](exemplos/marcadores-sem-coordenadas.json) e [posição proposta](exemplos/marcadores-posicao-proposta.json). Os exemplos usam o [contexto de O Farol de Inverno](exemplos/contexto-editorial.json).

## Formato 1

| Campo | Conteúdo |
| --- | --- |
| `formato`, `versao` | `marcadores` e o número 1. O intercâmbio tem versão própria. |
| `jogo` | `id` do projeto e `titulo` opcional. |
| `mapa` | Identificador do mapa do projeto. |
| `camadas` | Lista opcional de objetos com `identificador`, `titulo` e `icone` opcional. Declare categorias novas aqui. |
| `marcadores` | Lista de um ou mais registros. Cada registro traz `regiao`, `ponto`, `estado` e, conforme o caso, `base`, `posicao` e `pesquisa`. |

Os IDs têm até 100 caracteres, com letras minúsculas ASCII, números e hífens entre segmentos. Use o identificador estável do objetivo. Títulos podem mudar. O leitor rejeita propriedades desconhecidas ou repetidas, valores numéricos sem representação fiel e estruturas inválidas. O schema descreve a estrutura. O Studio também confere a identidade, as referências, os domínios e os limites relativos à imagem.

### Campos de ponto

- `identificador`, `titulo`, `texto` e `camada` são obrigatórios. A camada usa o ID, mesmo quando a categoria ainda precisa de associação.
- `conquistas` e `itens` são listas obrigatórias de IDs distintos, inclusive quando vazias. Cada item pertence a uma lista do projeto. Confira a cobertura das edições.
- `spoiler` é nulo ou contém `revelar_na_etapa` com o ID do capítulo e `texto` com a mensagem.
- `capitulo` identifica o capítulo principal. `passo` é o ID de uma etapa dele. `passosRelacionados` admite pares de IDs de capítulo e etapa após a indicação do capítulo principal.
- `destinosNoMapa` aponta para outros marcadores do mesmo mapa, inclusive em outra região. Os destinos precisam existir no mapa confirmado. Para uma cadeia de pontos novos, confirme primeiro os destinos.
- `termos_busca`, `icone` e `zoomDeAparicao` são opcionais. O zoom aceita valores de 0 a 7. O ícone aceita uma URL oficial ou uma referência local do projeto.

### Base e posição

`base` identifica o sistema da origem. Informe o ID em `regiao`, a referência exata em `imagem`, `unidade` igual a `px` e as dimensões originais inteiras em `largura` e `altura`. Para arquivos locais o Studio calcula `sha256` sobre os bytes da imagem. A referência `studio:` identifica a mídia no projeto. Ao transferir entre projetos, confira a imagem novamente. URLs externas exigem conferência visual da versão disponível. O Studio só carrega uma imagem remota por ação do autor.

`posicao` contém `x` e `y` em pixels da imagem original. O canto superior esquerdo é a origem. X cresce para a direita e Y para baixo. Os limites incluem as bordas, de 0 à largura e de 0 à altura. Decimais são aceitos. A escala da janela, os recortes e as margens ficam fora do cálculo. Coordenadas de outra imagem exigem novo posicionamento. O Studio mantém os valores fora dos limites para diagnóstico e os omite ao exportar a pendência.

| Estado | Regras |
| --- | --- |
| `sem-posicao` | Omita `posicao`. A base é opcional. |
| `proposta` | Informe `posicao`. Sem base identificada, o autor precisa apontar novamente o local. A revisão individual é obrigatória. |
| `verificada` | Exige posição, base e `pesquisa.fonteCoordenadas`. A confirmação da imagem e dos pontos cabe ao autor. |
| `confirmado` | Exportação de um ponto raster do projeto. Exige base e posição. A reimportação pede nova conferência. |
| `blocos` | Inventário de leitura de terreno avançado. Omite posição e base. Desmarque essas linhas na importação. O contexto editorial preserva a consulta aos vínculos específicos do terreno. |

### Pesquisa privada

`pesquisa` aceita textos em `localizacao`, `evidencias`, `observacoes`, `licenca` e `autorizacao`. Registre links HTTPS em `fonteLocalizacao`, `fonteCoordenadas`, `fonteMapa` e `fonteImagem`. `imagens` aceita uma lista de referências locais ou URLs oficiais. `videos` aceita links HTTPS do YouTube. As fontes de pesquisa ficam no projeto. Registre os créditos publicáveis em **Fontes e créditos** e no crédito do mapa.

## Revisão e aplicação

1. Confira o jogo, o mapa, os totais e as regiões. Abra cada linha para comparar os vínculos, as fontes e a posição. A busca e os filtros limitam a consulta. A seleção persiste entre páginas.
2. Por padrão, a seleção inclui somente pontos novos. Marque **Incluir atualizações e vínculos** para revisar IDs existentes. Confirme a finalidade de cada atualização. Desmarque conflitos ou escolha uma ocorrência de cada ID repetido.
3. Associe regiões e camadas existentes. Para criar uma camada declarada no arquivo, marque a categoria em **Criar camadas usadas na seleção**. Prepare novas regiões pelo editor. O lote preserva o raster original.
4. Abra um ponto elegível e confira a imagem. A caixa de confirmação da região aplica os pontos verificados ou confirmados elegíveis da seleção naquela região. A imagem precisa carregar com as dimensões declaradas. Qualquer mudança na seleção ou nas associações exige nova conferência. Para encaminhar tudo à fila, deixe as caixas desmarcadas.
5. Confira os totais de aplicação e de fila. **Confirmar importação** grava o lote em uma única operação de histórico. A revisão até esse momento é provisória.

O Studio preserva os pontos ausentes, os campos adicionais e as identidades existentes. As atualizações agregam conquistas, itens, destinos e etapas relacionadas. Um capítulo ou passo principal incompatível exige revisão no editor. Um spoiler existente permanece protegido quando o lote traz valor nulo. O autor controla a revisão pública do mapa.

## Exportação

Em **Exportar marcadores**, filtre por região, camada, estado ou pesquisa de título e ID. Marque ou desmarque os resultados e escolha **Salvar arquivo JSON** ou **Copiar JSON**. A seleção inclui somente os resultados do filtro atual. O arquivo leva as categorias usadas, as referências de mídia, as posições disponíveis e a pesquisa privada.

Uma atualização na fila pode coexistir com o ponto confirmado. A exportação de ambos gera duas linhas com o mesmo ID e um aviso. Na reimportação, selecione a versão desejada. A decisão de deixar uma pendência fora da publicação pertence ao projeto de origem. O arquivo de intercâmbio serve à autoria. Para entregar os arquivos oficiais, use [Publicação](publicacao.md).
