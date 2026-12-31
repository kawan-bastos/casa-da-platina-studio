# Intercâmbio de checklists

Em **Checklist → Importar checklist**, escolha um JSON local ou cole seu conteúdo e use **Analisar JSON**. A revisão trabalha sobre o rascunho aberto. O Studio só altera o projeto quando você confirma o lote.

O [schema](contratos/checklists-importacao.schema.json) descreve o formato `checklist`, versão 1. Ele aceita JSON UTF-8 de até 16 MiB, com chaves únicas e campos conhecidos. A versão do arquivo é independente do Studio, do projeto e da revisão pública. A revisão verifica os IDs, a cobertura e os destinos no projeto.

## Criar o arquivo

| Campo | Regra |
| --- | --- |
| `formato`, `versao` | Obrigatórios. Use a string `"checklist"` e o número `1`. |
| `jogo` | Objeto obrigatório. `id` identifica o projeto. `titulo` é opcional e serve para conferência. |
| `listas` | Array obrigatório com uma ou mais listas em ordem editorial. |
| `listas[].id` | Obrigatório e único entre listas. Reutilize o ID para atualizar a lista. |
| `listas[].titulo` | Texto obrigatório para uma lista nova. Opcional em atualizações. |
| `listas[].colecionaveis` | Booleano opcional. Use `true` para destacar a lista de colecionáveis no capítulo vinculado. |
| `listas[].edicoes` | IDs distintos de edições cadastradas ou a string `"todas"`. A escolha vale para a lista e todos os seus itens. |
| `listas[].itens` | Array ordenado com pelo menos um item para criar a lista. Omita para atualizar só os campos da lista ou incluir vínculos de lista. |
| `itens[].id`, `itens[].texto` | Ambos obrigatórios. O ID é único em toda a ficha. O texto descreve um objetivo individual. |
| `conquistas`, `capitulos`, `passos`, `marcadores` | Arrays opcionais de vínculos. Cada destino aparece uma vez. |
| `fontes` | Array opcional de objetos com `titulo`, `endereco` HTTPS e `provedor` opcional. |

Use até 100 caracteres por ID. São permitidas letras minúsculas ASCII, números e hífens simples entre segmentos. Use textos com conteúdo e omita valores opcionais ausentes. O leitor recusa campos desconhecidos, valores nulos, textos em branco e arrays vazios de IDs. O Studio valida URLs com domínio, sem credenciais ou porta personalizada.

Para uma lista nova sem `edicoes`, escolha a cobertura na revisão. Em uma lista existente, a omissão mantém a cobertura atual. A string `"todas"` representa todas as edições, inclusive futuras, e corresponde à ausência do campo na ficha. Para conteúdo exclusivo, crie uma lista própria. Cadastre antes as edições e expansões necessárias.

## Associar objetivos

| Destino | Campos obrigatórios | Efeito |
| --- | --- | --- |
| `conquistas[]` | `id`, `listas` | Acrescenta IDs de listas à conquista. A lista precisa cobrir todas as edições da conquista. |
| `capitulos[]` | `id`, `listas` | Acrescenta IDs de listas ao capítulo. |
| `passos[]` | `capitulo`, `id`, `itens` | Acrescenta IDs de itens à etapa identificada dentro do capítulo. |
| `marcadores[]` | `regiao`, `identificador`, `itens` | Acrescenta IDs de itens ao marcador existente na região. |

Inclua no arquivo os registros de checklist citados. A associação soma referências às atuais. Cada destino mantém seus demais dados, inclusive chaves Steam, grau, Gamerscore, instruções e coordenadas. A edição pertence à lista e à conquista. Capítulos, etapas e marcadores usam os objetos cadastrados, sem campo próprio de edição. A expansão vem dos vínculos com registros de conteúdo.

Se o roteiro ou o mapa estiver pendente, importe as listas primeiro. Depois, envie um lote com os mesmos IDs e os destinos cadastrados. Se uma etapa ainda usa posição legada, atribua um ID no editor de roteiro antes de vinculá-la. Regiões em blocos são de leitura. Consulte os vínculos de `guia` no [contexto editorial](contexto-editorial.md).

## Revisar e confirmar

1. Confira o jogo, as contagens e os conflitos. Abra uma lista para consultar seus itens. A pesquisa ignora acentos e caixa. Filtre por novidades, atualizações ou pendências. A revisão pagina os registros em grupos de 40.
2. **Somente novos registros** cria listas e acrescenta itens a listas existentes. **Incluir atualizações e vínculos** também permite alterar campos informados e acrescentar associações. Compare os valores atuais e propostos. Confirme a identidade antes de mudar o texto de um objetivo existente.
3. Desmarcar uma lista exclui seus itens e as referências a eles da seleção. Desmarcar um item exclui sua proposta e as novas referências a ele. A seleção preserva os registros e vínculos já gravados. Para criar uma lista, mantenha ao menos um item selecionado.
4. Para IDs repetidos, mantenha uma ocorrência ou use a ação de preservar a primeira ocorrência de cada lista ou item. O Studio sinaliza títulos e textos semelhantes. Confirme quando forem objetivos distintos. Se o arquivo usa outro ID para um objetivo existente, volte ao JSON e corrija o ID e suas referências. Um item de outra lista exige revisão individual no editor, com as proteções de transferência.
5. Corrija a cobertura e os IDs dos destinos na revisão. Desmarque uma associação para adiá-la. A redução de cobertura que afeta o roteiro ou o mapa exige revisão no editor individual. O Studio protege as edições publicadas e os IDs reservados no original ou em referências.
6. Escolha a posição de inserção de novas listas e de novos itens em cada lista. O padrão é o final. Para inserir depois de um registro, escolha a posição anterior ao seguinte. O lote mantém a ordem do arquivo entre novos registros e preserva as posições relativas dos anteriores. A revisão sinaliza inversões entre registros já existentes.
7. Para incorporar fontes, marque a opção correspondente. O Studio deduplica os endereços normalizados e acrescenta as novas fontes em **Informações do jogo**. Créditos anteriores permanecem na ficha.
8. **Confirmar importação** exige uma seleção com alterações e sem conflitos ativos. O lote inteiro ocupa uma ação de desfazer. O histórico, o salvamento automático e a recuperação usam a sessão normal. Se a base mudar, analise o JSON novamente. O projeto resultante precisa caber em 128 MiB.

## Exportar e reutilizar

Em **Exportar checklist**, escolha todas as listas ou a seleção. Uma lista marcada inclui todos os seus itens. Para uma seleção parcial, marque apenas os itens desejados. O arquivo inclui a lista de origem, sua cobertura e os vínculos pertinentes. **Copiar JSON** e **Salvar arquivo JSON** usam o mesmo formato.

Combine o escopo com filtros de edição e expansão. A edição filtra a aplicabilidade da lista. A expansão seleciona listas vinculadas diretamente a conquistas ou capítulos da expansão e itens vinculados por etapas ou marcadores. Um vínculo direto de lista inclui seus itens dentro do escopo escolhido. A exportação mantém a cobertura original e as referências dos registros incluídos. As fontes do grupo Jogo são opcionais e abrangem o grupo inteiro.

A exportação exige listas válidas. O diálogo avisa sobre vínculos omitidos de etapas sem ID e de `guia` em mapas avançados. Campos adicionais do rascunho ficam no projeto. A reimportação conserva os campos omitidos, os IDs e a ordem já salva. Registros idênticos dispensam atualização. Para preparar uma contribuição, use [Publicação](publicacao.md).

## Exemplos

O jogo fictício **O Farol de Inverno** reúne [conquistas](exemplos/conquistas-farol-de-inverno.json), [roteiro](exemplos/roteiros-importacao.json), [contexto](exemplos/contexto-editorial.json) e [checklists](exemplos/checklists-importacao.json). O [lote parcial](exemplos/checklists-importacao-parcial.json) acrescenta um frasco e propõe esclarecer a localização da lanterna. O autor pode aceitar apenas o novo item. Para criar os vínculos, use os destinos indicados no contexto ou deixe as associações pendentes.
