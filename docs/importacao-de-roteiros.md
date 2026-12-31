# Intercâmbio de roteiros

Use **Roteiro → Importar roteiro** para abrir um JSON local ou colar o texto. O Studio analisa o arquivo antes de mudar o projeto. O [schema](contratos/roteiros-importacao.schema.json) descreve a estrutura. Consulte o [exemplo completo](exemplos/roteiros-importacao.json), a [atualização parcial](exemplos/roteiros-importacao-parcial.json) e o [inventário correspondente](exemplos/contexto-editorial.json).

## Arquivo

Use JSON UTF-8 de até 16 MiB, com chaves únicas e sem comentários. O envelope tem `formato` igual a `roteiro`, `versao` igual a 1, `jogo` com `id` obrigatório e `titulo` opcional, e `capitulos` com pelo menos um capítulo. As listas opcionais `conquistas`, `marcadores` e `fontes` ficam na raiz. O ID do jogo deve coincidir com o do projeto. Uma diferença de título gera aviso. Campos desconhecidos no arquivo interrompem a leitura.

Use IDs de até 100 caracteres, com letras minúsculas de a a z, algarismos e hífens simples entre segmentos. Cada capítulo tem ID único no guia. Cada etapa tem ID único no capítulo. A combinação precisa produzir uma âncora única. Preserve IDs mesmo ao mudar títulos. Para um registro legado sem ID, use `legado` com a posição original a partir de 1, contando inclusive registros com ID. A posição serve de indicação para o autor, que precisa confirmar o destino de uma atualização. Atribua um ID somente pelo editor individual.

| Registro | Campos para inclusão | Campos opcionais |
| --- | --- | --- |
| Capítulo | `id`, `titulo`, `local`, `passos` com pelo menos uma etapa | `aviso`, `expansao`, `listas` |
| Etapa | `id`, `titulo`, `onde`, `instrucoes` com uma ou mais ações em ordem, `conferir` | `aviso`, `itens`, `foto`, `video` |
| Foto | `imagem`, `descricao` | — |
| Vídeo | `video`, `titulo`, `canal`, `inicio` | `fim`, `resumo` |
| Conquista | `id`, `capitulo` | `passos` |
| Marcador | `identificador`, `regiao`, `capitulo` | `passo` |
| Fonte | `titulo`, `endereco` | `provedor` |

Textos devem ter conteúdo. As listas de IDs usam valores distintos. A ausência de `expansao` em um novo capítulo indica o jogo base. Para uma expansão, use o ID cadastrado. Em uma atualização, omita os campos que deseja manter. O Studio valida o resultado combinado com o registro atual. Para acrescentar etapas, basta identificar o capítulo e enviar os novos passos. Um capítulo existente pode receber apenas uma mudança de título ou aviso. A ausência de registros preserva o conteúdo atual. Para remover um campo ou desvincular um registro, use o editor individual.

## Revisão

1. Confira o jogo, os totais e os conflitos. **Apenas registros novos** permite acrescentar etapas em capítulos existentes. **Incluir atualizações e vínculos** habilita as alterações de registros existentes e as associações nas conquistas e no mapa.
2. Pesquise o texto ou o ID e filtre capítulos por conflitos, novidades ou atualizações. Expanda o capítulo e suas etapas. A revisão pagina grupos de 40. Use **Preservar** para manter um campo atual. As instruções enviadas substituem a sequência inteira. Fotos e vídeos preservam propriedades omitidas.
3. Desmarque duplicatas e registros indesejados. Desmarcar um capítulo suspende todas as suas etapas. Revise os vínculos que dependem deles. Confirme correspondências ambíguas pelo seletor de destino. O título serve de alerta. O ID existente prevalece. Se um novo ID coincidir com o título de um registro ou houver legados, confirme a inclusão ou escolha o destino correto.
4. Escolha onde inserir os novos capítulos e as novas etapas de cada capítulo. **Antes de** um registro ou **Ao final** define o ponto de inserção. Para inserir depois de um registro, escolha o seguinte ou o final. O bloco conserva a ordem do arquivo. As atualizações mantêm a ordem atual, com aviso se a sequência recebida divergir.
5. Confira as referências e corrija os IDs ou desmarque os vínculos pendentes. Para uma lista ou item ainda inexistente, preserve o campo atual ou corrija o JSON. Em **Fontes**, escolha se deseja incorporar os endereços novos ao grupo Roteiro. Use HTTPS com domínio, sem credenciais ou portas personalizadas. A comparação usa o endereço normalizado. Créditos anteriores são preservados.
6. Confirme a importação. O Studio recalcula a proposta, confere as âncoras e aplica as mudanças em uma operação de histórico. Se o projeto mudar durante a revisão, volte ao JSON e analise novamente. O projeto tem limite de 128 MiB. Use **Desfazer** para reverter o lote inteiro.

## Vínculos

`listas` no capítulo e `itens` na etapa acrescentam referências existentes. Os itens têm IDs únicos na ficha. A exibição respeita as edições da lista. Em `conquistas`, use o ID interno, o ID do capítulo e, se necessário, os IDs das etapas selecionadas nesse capítulo. O Studio verifica as edições, a expansão e as listas da conquista. A operação acrescenta etapas a `conquista.passos`, preservando a primeira como destino de navegação. O cartão aparece na última. Um capítulo já vinculado exige revisão individual para trocar de destino.

Cada entrada de `marcadores` identifica um ponto dentro de uma região existente. O vínculo principal usa `capitulo` e `passo`. Etapas adicionais entram em `passosRelacionados`. Use uma entrada por destino. Um ponto com outro capítulo principal exige uma etapa identificada para receber um vínculo adicional. Regiões em blocos são somente leitura. Destinos entre marcadores, revelações de spoilers e vínculos numéricos legados ficam a cargo dos editores próprios.

## Mídias e exportação

A foto exige uma URL HTTPS de imagem aceita pela [biblioteca](midias.md) e uma descrição. Use os caminhos oficiais do Pages da Casa da Platina, Steam ou Exophase. A biblioteca reutiliza URLs. Confira a disponibilidade e a autorização de uso na publicação. A prévia remota depende de ação explícita.

Use o ID de 11 caracteres do YouTube em `video.video`. Os tempos são segundos inteiros a partir de zero. O fim, quando informado, deve ser posterior ao início. O vídeo conserva a reprodução sob comando do jogador. Para editar a mídia, abra a etapa.

Em **Exportar roteiro**, escolha o roteiro inteiro ou a seleção. Marcar um capítulo inclui todas as etapas. Marcar etapas avulsas inclui os dados do capítulo e somente essas etapas. **Salvar arquivo JSON** e **Copiar JSON** usam o mesmo contrato. A exportação inclui os vínculos do recorte e as fontes do grupo Roteiro. Fotos locais preparadas usam a URL de publicação. Fotos locais pendentes são omitidas com aviso. Guarde os originais no projeto. A reimportação preserva os campos omitidos. Registros incompletos exigem correção antes da exportação.

O arquivo de intercâmbio serve para autoria. Para entregar a ficha, o catálogo, o mapa e as mídias, siga o [fluxo de publicação](publicacao.md).
