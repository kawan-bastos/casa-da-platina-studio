# Validação e publicação no Studio

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Conferir o guia

Após [importar informações](importacao-de-informacoes.md), reveja os diagnósticos de catálogo, ficha, galeria, fontes e mídias. Confirme as URLs, os destinos locais, os créditos e as autorizações. Uma alteração do rascunho invalida as declarações anteriores. Revise a versão pública manualmente. O JSON editorial serve para autoria e a contribuição segue as regras oficiais.

Após [importar marcadores](importacao-de-marcadores.md), abra os diagnósticos de **Marcadores pendentes**. A fila ativa impede a contribuição. Resolva posições, imagens, associações e vínculos em **Mapas** ou use **Deixar fora da publicação** em cada registro. A escolha gera um aviso e aparece no relatório. A contribuição usa a versão já confirmada de um ponto com atualização pendente. A pesquisa e as propostas ficam no projeto.

Confira os créditos das imagens, as licenças e a autorização das fontes. A confirmação de um ponto altera o mapa. Se já publicado, incremente a revisão do mapa manualmente. O limite de 4 MiB considera o pacote oficial, incluindo o envelope.

Após [importar checklists](importacao-de-checklists.md), confira a cobertura das listas, os objetivos vinculados e os créditos. Compare os IDs e as listas de origem com a referência publicada. Uma nova associação em um marcador altera o mapa. Confira a revisão correspondente e os limites oficiais de 1 MiB para o guia e 4 MiB para o mapa antes de preparar a contribuição.

Após [importar o roteiro](importacao-de-roteiros.md), confira as conquistas, as etapas de destino, os marcadores, as fontes e a disponibilidade das imagens. Se a ficha ou o mapa publicado mudou, incremente manualmente a revisão correspondente. O JSON de autoria contém um recorte editorial. Use **Publicação** para preparar a contribuição completa.

Abra **Validação** pela navegação lateral ou pelo estado no cabeçalho dos editores. Filtre por erro, aviso ou informação. Os grupos correspondem aos editores disponíveis. Use **Detalhes** para consultar o caminho e o código do contrato. Cada chamada oficial informa seu primeiro problema. A correção de um registro pode revelar outra pendência.

| Estado | Significado |
| --- | --- |
| Rascunho incompleto | Há campos ou arquivos necessários em aberto. |
| Estrutura inválida | A leitura encontrou dados incompatíveis. |
| Estrutura válida | O conjunto passou pela leitura estrutural e ainda tem impedimentos à exportação formal. |
| Exportável para revisão editorial | A análise local permitiu preparar a contribuição. O mantenedor decide a aprovação. |
| Revisão editorial registrada | O autor marcou todas as conferências humanas. A indicação acompanha o estado técnico. |

A sessão permite salvar e recuperar em qualquer estado. **Ir ao editor** usa os índices do JSON bruto para selecionar o registro, inclusive em listas com IDs duplicados. A seleção de capítulos, etapas e itens usa as chaves locais dos editores. Galeria, fontes, créditos e preparação abrem a aba pertinente. O Studio mantém a mensagem original junto ao formulário até a próxima edição. Quando o campo exato está indisponível, consulte o editor da seção. Na 0.9.0, os diagnósticos de mapa abrem [Mapas](mapas.md) e selecionam a região, a camada ou o ponto indicado quando disponível. A correção de uma fonte de mapa inválida pode exigir uma nova importação em outro projeto.

## Arquitetura da análise

O editor compartilha o estado da sessão com `editorial/validacao.ts`. O cabeçalho pode apresentar **Verificando…** durante a digitação. As telas de revisão usam o projeto atual. A exportação calcula novamente a análise a partir da mesma versão imutável em memória. O salvamento automático usa sua fila própria.

1. `biblioteca.ts` indexa associações e projeta os destinos preparados em cópias dos caminhos alterados. O projeto e a base importada conservam os objetos brutos.
2. O Studio confere os envelopes. `lerEntradaDoCatalogo`, `validarFichaOficial` e `validarMapaOficial` verificam a estrutura. A leitura de catálogo indica a ausência de uma entrada válida sem detalhar cada campo.
3. Em pacotes do Pages de esquema 2, `fonteEditorial` retira `id`, `versao` e `versao_esquema` da raiz da cópia. A entrada mantém o ID e as revisões. As fontes editoriais sem envelope preservam seus campos. O Studio conserva a forma original nas cópias de rascunho.
4. `validarPublicacaoDeGuia` recebe a entrada e as fontes efetivas. Confere, entre outros requisitos, a galeria, as famílias de plataformas, as edições, a cobertura Steam, os vínculos e o tamanho dos pacotes com os campos de distribuição.
5. `conferirRevisaoDeGuia` recebe a revisão atual e a anterior lida estruturalmente. Uma base incompleta impede a comparação. As verificações de incremento, mídias e arquivos são independentes.
6. `navegacao.ts` identifica o editor e resolve o caminho. `interface/edicao.tsx` seleciona o registro. `interface/publicacao.tsx` apresenta as duas áreas. Os avisos e informações orientam a revisão. Os erros bloqueiam a contribuição.

## Comparar e preservar identidades

Em **Alterações desde a importação**, abra os grupos para ver registros novos, alterados, removidos e reordenados. `comparacao.ts` usa IDs por coleção, capítulo e lista. Para etapas antigas sem ID, a posição é uma aproximação. Mover uma etapa legada pode aparecer como alteração de várias posições. O resumo inclui as associações de mídias, vínculos, metadados, fontes e mapa. A decisão de incremento usa o conteúdo completo, inclusive campos desconhecidos e ordem das listas.

Preserve a finalidade de cada objetivo publicado. Para outro objetivo, crie um novo registro. Os editores protegem IDs importados e os vínculos de origem. O contrato confere o jogo, a plataforma de cada edição, as expansões, as conquistas, os capítulos, os passos identificados, as listas e seus itens, a cobertura de edições, a platina, o AppID e as chaves Steam. Para o mapa, confere o identificador, as camadas, as regiões e os marcadores. O significado de uma mudança de texto exige revisão humana.

Em **Informações gerais**, altere a revisão do guia. A revisão independente do mapa fica em **Arquivos do guia** e em **Mapas**. O Studio compara as fontes com os valores autoritativos da base, como o publicador. Alterações no conteúdo exigem incremento da revisão correspondente. Metadados exclusivos do catálogo podem manter as revisões. Salvar, recuperar e exportar conservam a referência anterior. Verifique a base oficial no Git antes de incorporar a contribuição.

O esquema do catálogo é 1. Guia e mapa usam esquema 2 na distribuição. Os limites são 1 MiB para o guia e 4 MiB para o mapa, medidos no JSON compacto do publicador com a quebra de linha. O Studio verifica se a entrada sozinha cabe no limite de 4 MiB. O tamanho do catálogo completo depende da incorporação pelo mantenedor.

## Mídias e conferências humanas

Em **Mídias**, prepare o destino de cada arquivo usado. O nome combina o nome normalizado com o identificador local. O Studio conserva o original, reutiliza a mesma cópia em todos os usos e inclui apenas arquivos vinculados. Confira colisões e repetições no inventário. A projeção cobre catálogo, capa, panorama, galeria, conquistas, etapas e imagens de mapa. Regiões com terreno em blocos mantêm a imagem vazia prevista pelo contrato.

A exportação formal recusa referências locais pendentes, imagens ausentes, destinos conflitantes e referências temporárias ou incorporadas detectadas. Nos campos adicionais, a análise procura identificadores internos, caminhos locais, URLs temporárias e assinaturas de imagens em Base64. Campos desconhecidos exigem revisão do autor. A validação de origem usa a política oficial. Em **Publicação**, confirme individualmente as novas URLs de imagens já disponíveis. A confirmação é uma declaração do autor. Referências importadas e vídeos também exigem conferência de disponibilidade. A publicação dos arquivos locais depende de aprovação e envio.

A seção **Conferência editorial** registra onze declarações. Confira precisão, conquistas, perdíveis, pontos de não retorno, instruções, colecionáveis, vínculos, fontes, créditos, autorizações e plataformas. Os campos oficiais de fontes e validação ficam na ficha. As notas privadas ficam no projeto. As declarações aparecem no relatório, inclusive as pendentes. Alterações no rascunho ou na biblioteca pela sessão limpam as marcações anteriores. Desfazer recupera a versão correspondente. Projetos antigos abrem sem as propriedades opcionais `revisaoEditorial` e `urlsConfirmadas`.

## Escolher a saída

- **Salvar projeto** mantém o trabalho completo em `.platina-studio`, com biblioteca, base importada e notas.
- **Exportar cópias** produz JSONs para revisão informal ou recuperação. O autor recebe avisos sobre impedimentos e mídias. Imagens locais sem preparo podem sair com endereço vazio. Imagens preparadas exigem entrega separada.
- **Publicação → Exportar contribuição** exige análise local sem erros. Revise o inventário, confirme a operação e escolha o diretório pai no diálogo nativo. Cada tentativa cria uma pasta exclusiva.

```text
contribuicao-<id>-<sufixo>/
├── conteudo/
│   ├── guia-<id>.json
│   ├── mapa-<id>.json                 quando aplicável
│   └── midias/<id>/<arquivo>          imagens locais utilizadas
├── entrada-catalogo.json
└── relatorio-de-exportacao.md
```

`editorial/publicacao.ts` gera os JSONs, o inventário e o relatório em português. O relatório contém data UTC, versões, contagens, plataformas, edições, resultado técnico, diferenças, avisos, mídias e declarações. A composição usa dados editoriais selecionados e caminhos relativos. As notas privadas e os caminhos do projeto ficam fora da saída. Revise os textos e campos extras antes de compartilhar.

O comando nativo `exportar_contribuicao` recebe dados e nomes, escolhe o diretório em diálogo e constrói os caminhos. O Rust valida componentes, extensões, associação das imagens, tamanho, assinaturas e unicidade. A pasta temporária recebe `EXPORTACAO-INCOMPLETA.txt` até a sincronização de todos os arquivos criados exclusivamente. A conclusão remove o marcador e conserva a pasta. Falhas acionam a limpeza do temporário. Em uma interrupção abrupta, trate qualquer pasta com o marcador como incompleta.

## Entregar ao mantenedor

1. Revise os arquivos, o relatório e as permissões de uso.
2. Adicione a fonte do guia a `conteudo/` e incorpore a entrada à lista `guias` de `conteudo/catalogo-dos-guias.json`.
3. Adicione o mapa e as imagens autorizadas a seus destinos, se aplicável. Confira colisões com os arquivos já existentes no repositório.
4. Abra a contribuição pelo GitHub e aguarde revisão, aprovação e publicação oficial.

O mantenedor verifica o catálogo integral, a revisão anterior do Git e os arquivos publicados. O publicador monta os pacotes do Pages e copia `conteudo/midias/` para `midias/`. A exportação local dispensa autenticação no GitHub. [Fluxo oficial](https://github.com/kawan-bastos/casa-da-platina/blob/5f0dadfa59b96d3f913b4fd8957d8e8e031ace1d/docs/publicar-guias-no-github-pages.md#revisar-uma-exportação-do-studio)

## Aceitação pendente

O roteiro abaixo foi definido na versão original. A [matriz da RC1](matriz-de-aceitacao.md) registra os resultados parciais e as combinações ainda pendentes.

- [ ] Abrir projetos antigos, salvar rascunhos e recuperar snapshots. Conferir mudanças nas marcações, desfazer, refazer, fechamento seguro e preservação da base.
- [ ] Provocar erros independentes no catálogo, ficha e mapa. Corrigir o primeiro erro e conferir o seguinte. Verificar seleção de edição, conquista, capítulo, passo, lista, item, mídia e fonte. Repetir com IDs duplicados, registros ausentes, busca e filtros ativos.
- [ ] Testar cobertura Steam, AppID, chaves, platina, vínculos inexistentes, mudança de plataforma e redução de aplicabilidade. Confirmar bloqueios e avisos.
- [ ] Importar A Short Hike e conferir os 16 passos sem ID, as chaves Steam e o ciclo sem alterações. Alterar somente o catálogo e depois o roteiro. Conferir o incremento manual.
- [ ] Importar Elden Ring com as quatro edições e o mapa. Preservar blocos, regiões, marcadores e vínculos. Separar mudanças de mapa e guia. Repetir com envelopes do Pages e campos futuros.
- [ ] Montar Farol da Serra, o guia fictício da suíte, com capítulo, etapa, conquista, lista, galeria, fontes e créditos. Preparar arquivos locais, registrar conferências e exportar com e sem mapa.
- [ ] Conferir arquivos livres, repetidos, ausentes, corrompidos e destinos em conflito. Alterar o ID após preparo. Conferir URLs importadas e novas, referências em campos extras, caminhos locais, Base64 e prévias temporárias.
- [ ] Conferir limites com caracteres multibyte e campos de envelope. Verificar a mensagem sobre o catálogo integral. Conferir o relatório, a privacidade, os bytes das imagens e a preservação dos objetos brutos.
- [ ] Cancelar o diálogo, repetir exportações, simular falta de espaço, acesso negado, interrupção e tentativa de sobrescrita. Conferir o marcador, o histórico e o projeto original.
- [ ] Verificar teclado, foco, mensagens, rolagem e leitura em Full HD e QHD.
- [ ] Medir memória, latência de edição, validação, salvamento, recuperação, histórico e exportação com centenas de conquistas, milhares de etapas e itens e bibliotecas pequenas e próximas de 32 MiB. Repetir perto de 128 MiB de projeto, com salvamento concorrente e 100 alterações em sessão.

O Base64 aumenta o volume em cerca de um terço. O histórico da sessão compartilha objetos, mas a recuperação e os snapshots persistentes armazenam o projeto completo. A comunicação nativa pode criar cópias temporárias das imagens usadas. A exportação decodifica um arquivo por vez. Consulte as [medições da RC1](desempenho.md).

**Nenhum teste, compilação ou execução do aplicativo foi realizado nesta tarefa, conforme solicitado pelo mantenedor.**

## Verificação da RC.2

As fronteiras de 4 MiB foram verificadas para o mapa e a entrada de catálogo isolada, incluindo o envelope e a quebra de linha. O processo interrompido deixou o marcador de incompletude e uma tentativa posterior criou outra pasta. O publicador em cópia local da revisão `db95ca5` aceitou A Short Hike, Elden Ring e Farol da Serra. A disponibilidade de URLs e a aprovação editorial seguem sob conferência humana. Consulte a [matriz da RC.2](matriz-rc2.md).
