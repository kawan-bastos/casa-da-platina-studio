# Intercâmbio de informações gerais

Em **Informações gerais**, use **Importar informações** ou **Exportar informações**. Os mesmos comandos ficam em **Antes de começar**, **Mídias** e **Fontes e créditos**. Em Antes de começar, o botão de entrada se chama **Importar preparação**.

Consulte o [schema](contratos/informacoes-importacao.schema.json) e os exemplos [completo](exemplos/informacoes-importacao.json) e [parcial](exemplos/informacoes-importacao-parcial.json). O jogo, os dados e os endereços dos exemplos são fictícios. Para pesquisar um jogo real, siga as [instruções de produção](producao-de-informacoes-com-ia.md).

## Revisão e confirmação

1. Abra um arquivo JSON UTF-8 de até 16 MiB ou cole o conteúdo e escolha **Analisar JSON**. O Studio confere a estrutura, a identidade e as referências. Chaves repetidas, grupos vazios, listas editoriais vazias e propriedades desconhecidas impedem a leitura.
2. Confira o jogo, os destinos, os valores atuais e os propostos. Marque por campo, registro ou grupo. **Selecionar elegíveis** abrange todas as seções, exceto coleção e destaque. Marque esses dois campos individualmente. O botão de confirmação identifica a curadoria escolhida.
3. Para parágrafos, informações, recomendações e ações, a seleção acrescenta ao final. Para substituir um item, escolha explicitamente o destino e confira o texto atual. Cada alvo pode receber uma atualização. A posição e o título servem apenas para localizar o registro. Desmarque para preservar o conteúdo. Itens idênticos já presentes ficam bloqueados.
4. Revise a ordem das capturas com **Subir** e **Descer**. Confira os diagnósticos da seleção e as pendências do projeto. Um valor inválido fica indisponível. A revisão admite rascunhos com pendências de publicação.
5. Confirme o conjunto. O Studio confere a base da revisão e registra a operação na sessão. Se o projeto mudou, volte e analise novamente. Use **Desfazer** para recuperar todo o estado anterior e **Refazer** para reaplicar. A prévia interna e a visualização na Casa da Platina usam o rascunho atualizado.

## Envelope e cobertura

**Só catálogo**, **Só ficha** e **Só preparação** substituem a seleção da revisão pelos campos elegíveis do destino. A curadoria continua individual. Na exportação, **Só catálogo** e **Só ficha** incluem todos os campos disponíveis do destino, independentemente da seção que os apresenta.

Use `formato` igual a `"informacoes"`, `versao` igual a 1 e `jogo.id` idêntico ao identificador do projeto. Inclua pelo menos um campo de `catalogo` ou `ficha`. Os demais campos são opcionais. Omita dados ausentes. Nulos e textos em branco são inválidos. A versão do formato é independente do Studio, do projeto e das revisões públicas.

`jogo.titulo` identifica o arquivo. Para propor a edição do nome, use `catalogo.titulo`. Uma divergência de título pede conferência. `jogo.edicoes` contém referências com `id`, `rotulo` e `plataforma` (steam, playstation ou xbox). `jogo.expansoes` contém `id` e `titulo`. Esses inventários podem ser parciais. IDs duplicados, referências inexistentes e diferenças nos dados informados impedem a aplicação. Use o rótulo cadastrado da edição nativa e descreva a retrocompatibilidade em texto.

As famílias do catálogo continuam sob controle de **Plataformas e edições**. O Studio compara a cobertura com a sincronização do editor e sinaliza divergências. A importação preserva IDs, revisões, plataformas, edições, expansões, AppIDs, chaves Steam, metas, conquistas, roteiro, checklists, mapas e pendências cartográficas.

## Destinos do catálogo

| Campo em `catalogo` | Conteúdo |
| --- | --- |
| `titulo` | Nome do jogo |
| `semPerdiveis` | Booleano. Use false quando houver perdíveis |
| `estimativas.dificuldade` | Objeto com `minimo` positivo até 10 e `maximo` opcional |
| `estimativas.tempo` | Mesmo formato, em horas, até 10.000 |
| `ficha.resumo` | Texto curto para o catálogo |
| `ficha.fonteDaDificuldade` | Objeto com `nome` e `url` HTTPS |
| `ficha.colecao` | Uma coleção entre remakes, novos, atualizados e descobrir |
| `ficha.destaque` | true para incluir no carrossel |
| `ficha.plataformasDeBusca` | Lista de nomes de famílias ou rótulos de edições cadastradas |
| `ficha.imagem` e `ficha.arte` | Capa vertical e arte panorâmica do catálogo |

O máximo deve ser igual ou superior ao mínimo. A omissão preserva o máximo existente e bloqueia um intervalo incompatível. O contrato aceita números positivos, inclusive fracionários. Para a dificuldade editorial, use a escala de 1 a 10. O catálogo comporta uma única coleção. Para retirar a coleção ou o destaque, use o editor. Um projeto sem catálogo aceita os campos da ficha.

## Destinos da ficha

| Campo em `ficha` | Conteúdo |
| --- | --- |
| `descricao` | Texto completo da visão geral. Separe parágrafos com uma linha em branco |
| `sobrePlatina` | Lista de parágrafos sobre dificuldade, tempo, perdíveis, jornadas e 100% |
| `informacoes` | Lista de objetos com `titulo` e `texto` para desenvolvedora, publicadora, gênero, modo, idiomas ou edição |
| `preparacao.aviso` | Texto de abertura |
| `preparacao.blocos` | Recomendações com `titulo` e lista de `paragrafos`. Use `grupo` igual a `"acompanhamento"` para acompanhamento |
| `preparacao.plano` | Ações ordenadas com `titulo` e `paragrafos`, sem grupo |
| `capa` e `arte` | Capa vertical e arte panorâmica da ficha |
| `capturas` | Lista ordenada de objetos com `imagem` e `descricao` |
| `justificativaDasCapturas` | Justificativa para quatro a seis imagens |
| `fontes` | Lista de objetos com `titulo`, `endereco` HTTPS, `provedor` opcional e `grupo` opcional (jogo, conquistas ou roteiro) |
| `creditosDeMidia` | Lista de textos de atribuição |
| `validacao.fontes` e `validacao.jogo` | Relatos textuais de conferência efetiva |
| `atualizacoes` | Lista com `titulo`, `endereco`, `data` no formato AAAA-MM-DD e `resumo` opcional |

O resumo e a descrição têm funções distintas. O plano é orientação editorial em texto. Os blocos conservam a edição manual e a ordenação de parágrafos. A ficha genérica não prevê campos próprios de hardware, contagens calculadas, autor separado da fonte, licenças ou créditos por captura. Registre requisitos de sistema e condições de uso no relatório externo. O aplicativo principal pode oferecer requisitos de sistema como complemento próprio.

## Imagens e fontes

Cada destino exige uma escolha. A imagem válida do catálogo tem prioridade e a ficha fornece a alternativa. Use URLs HTTPS de imagens aceitas pelo [contrato de mídias](midias.md) ou identificadores `studio:` já cadastrados na biblioteca. Confirme orientação, disponibilidade e uso autorizado. O Studio registra URLs selecionadas sem baixar arquivos. Imagens locais continuam sujeitas à preparação de destinos.

A galeria preserva capturas ausentes do lote. A chave considera o endereço sem consulta e, para Steam, ignora variantes de tamanho JPEG. Uma correspondência permite atualizar a descrição e ordenar o registro mantendo a referência existente. A ordem escolhida ocupa as posições selecionadas e as novas posições ao final. A publicação exige quatro cenas distintas, justificativa de quatro a seis e recomenda sete.

Fontes com o mesmo endereço normalizado ficam bloqueadas. A bibliografia existente permanece íntegra. Atualizações usam a combinação de data e endereço. A atribuição é texto editorial, e a autorização exige conferência independente. A importação não assina declarações de publicação.

## Exportação

Em **Exportar informações**, marque os campos desejados ou escolha **Selecionar tudo**. A seção de origem define a seleção inicial. **Salvar arquivo JSON** sugere `informacoes.json`. **Copiar JSON** envia a mesma estrutura à área de transferência. A saída inclui identidade e referências de edição e expansão. Listas selecionadas seguem a ordem do projeto.

O Studio projeta os campos conhecidos e avisa sobre valores incompletos, inválidos ou identificados como privados. Revise os textos livres antes de compartilhar. Uma imagem local sai apenas como identificador opaco, utilizável com a mesma biblioteca. O JSON não leva binários, caminhos de armazenamento ou histórico. A publicação segue o [fluxo de contribuição](publicacao.md).

O schema descreve a forma de um lote válido. O Studio também verifica intervalos, identidade, endereços e registros do projeto. Um arquivo pode conter propostas bloqueadas na revisão. A seleção e o diagnóstico humano continuam necessários.
