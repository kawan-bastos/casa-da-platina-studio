# Editor de mapas

Na beta 0.15, **Importar marcadores** e **Exportar marcadores** usam o [intercâmbio editorial](importacao-de-marcadores.md). **Marcadores pendentes** alterna a lista de exploração com a fila. O [posicionamento assistido](posicionamento-assistido.md) usa a mesma câmera e a mesma posição provisória. O gerador de IDs considera também a fila. As dependências de uma pendência protegem regiões, camadas e destinos.

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Criar ou importar

Abra **Mapas** com uma entrada de catálogo. **Criar mapa** usa o ID do jogo como identificador inicial e grava `catalogo.mapa` com formato 2 e revisão `1.0.0`, junto da fonte `{ mapa: { identificador, titulo, camadas, regioes } }`. As coleções começam vazias. A criação é opcional. Se a entrada já anuncia um mapa, importe a fonte correspondente. O título, o crédito opcional e a revisão ficam nas propriedades do mapa.

Na esquerda, **Explorar** reúne regiões, camadas e marcadores. O centro mostra a imagem e os controles de navegação. À direita, **Propriedades** acompanha a seleção. Recolha os painéis para ampliar a área útil. Os botões **Subir** e **Descer** alteram a ordem editorial. A busca, os filtros e as caixas de visibilidade das camadas afetam apenas a consulta.

Crie uma região, escolha a imagem e adicione uma camada. Os IDs de regiões e camadas são gerados a partir do título em espaços separados. O ID de um ponto é único no mapa inteiro. O gerador reserva os IDs da fonte importada e do rascunho. Renomear preserva a identidade. Para excluir uma região nova, resolva primeiro todos os seus pontos. Para excluir uma camada nova, desvincule seus marcadores. Os itens importados e os pontos com destinos de entrada têm exclusão bloqueada.

## Imagens e limites

**Importar imagem** usa a biblioteca local, que mantém os bytes originais. Também é possível selecionar um arquivo já cadastrado ou informar uma URL oficial. A importação e a seleção local medem a imagem decodificada. Para uma URL, escolha **Carregar pela internet** e confirme **Usar dimensões da imagem**. Antes dessa confirmação, uma região nova pode ficar com dimensões pendentes. O Studio compara os valores declarados com as dimensões naturais ao carregar e sinaliza divergências na área cartográfica.

O limite por arquivo local é 12 MiB. A biblioteca admite 32 MiB no projeto e a decodificação aceita até 40 megapixels. Use PNG, JPEG, WebP ou AVIF. Uma imagem maior exige outro arquivo autorizado dentro dos limites ou um endereço permitido pelo contrato. O Studio preserva a resolução. A imagem remota depende de autorização explícita e da conexão. A disponibilidade e a origem devem ser conferidas pelo autor. Registre fontes, créditos e autorização em **Fontes e créditos**.

A substituição em uma região nova com pontos exige confirmação. O Studio mantém os valores de X e Y e sinaliza posições fora da nova área. Confira também mudanças de enquadramento com dimensões iguais. Por precaução, a imagem e as dimensões de regiões importadas ficam bloqueadas. Essa proteção também vale para uma região importada sem pontos.

## Coordenadas e navegação

A origem fica no canto superior esquerdo da imagem. Largura e altura são inteiros positivos seguros. X e Y admitem frações e incluem as bordas, de zero até a largura e a altura. O editor mantém a precisão numérica do JavaScript. Os valores importados fora da área permanecem disponíveis para correção.

A escala inicial é o menor quociente entre as dimensões do painel e as da imagem. O deslocamento centraliza a imagem e inclui as margens. Para cada eixo, a posição visual é o deslocamento somado à coordenada original multiplicada pela escala. A transformação inversa subtrai o deslocamento e divide pela escala. A origem do ponteiro é calculada com a posição atual do painel na janela, em pixels CSS. A câmera recusa cliques externos antes da conversão.

Arraste para deslocar a imagem. Use a roda para aproximar em torno do ponteiro ou os botões **−** e **+** em torno do centro. **Ajustar** restaura o enquadramento inicial. **Centralizar** conserva o zoom. **Localizar** centraliza o ponto selecionado. Com foco no painel, use as setas, **+**, **−** e **Home**. Na ferramenta de posicionamento, **Enter** utiliza a mira central.

## Marcadores e referências

Selecione a região e a camada. Acione **Novo marcador** e clique na imagem. Preencha título e descrição, revise os vínculos e confirme. A posição provisória aparece em amarelo. **Esc** ou **Cancelar** descarta a operação. Para corrigir uma posição, use **Reposicionar** ou edite X e Y. A confirmação envia um único projeto à sessão. A mudança de finalidade de um objetivo publicado exige outro ponto.

**Duplicar** permite escolher a nova posição e reaproveita título, descrição e camada. A cópia recebe um ID novo ao confirmar. Revise conquistas, itens, roteiro, destinos e spoiler. A busca considera também os IDs, o texto, os termos de busca, a região e a camada. Filtre por região atual, camada, vínculos, spoilers ou pendências. A seleção de um resultado abre a região e focaliza o ponto.

- **Conquistas e itens** mostram os títulos ou textos, as edições aplicáveis e a lista de origem. Os vínculos guardam IDs. Use os botões de cada associação para abrir o registro do guia.
- **Roteiro** aceita um capítulo principal, uma etapa desse capítulo e pares adicionais de capítulo e etapa. Para vincular uma etapa antiga sem ID, atribua o identificador explicitamente no roteiro. O capítulo principal é necessário para etapas relacionadas.
- **Destinos no mapa** apontam para outros IDs do mesmo mapa, inclusive em outra região. O painel mostra as ligações de entrada e permite seguir as saídas. A exclusão exige resolver os destinos de entrada.
- **Spoiler** usa uma mensagem e o ID do capítulo em `revelar_na_etapa`. **Conferir na prévia** abre o ponto confirmado. Compare **Sem spoilers**, **Com base no progresso** e **Completo**. A simulação mantém o progresso por edição.
- **Ícones** usam mídias da biblioteca. Um ponto pode usar o ícone da camada. O editor apresenta os pontos como círculos para facilitar a seleção. A prévia mostra o ícone no cartão. O zoom de aparição é um metadado editorial de 0 a 7, sem ocultação automática na edição.

Os painéis de roteiro, conquistas e checklist oferecem acesso de volta aos pontos associados. Vínculos incompletos ficam sujeitos à validação oficial. Para sair do editor com uma alteração provisória, confirme primeiro o ponto. A navegação para outra seção encerra a edição provisória.

## Arquitetura, publicação e compatibilidade

`editorial/mapas.ts` opera nos objetos brutos e indexa IDs, referências e destinos. `editorial/cartografia.ts` calcula escala, deslocamento, conversão e amostragem. `interface/mapas.tsx` organiza a seleção e as operações. `interface/vinculos-mapa.tsx` apresenta os seletores. `interface/cartografia.tsx` compartilha a imagem e a câmera com a prévia. A sessão recebe os objetos confirmados e aplica as regras existentes de salvamento, recuperação, histórico e desfazer. Campos adicionais permanecem nas cópias estruturais.

A câmera altera o enquadramento de um único plano. Os pontos usam posições relativas às dimensões da imagem. A lista mostra 50 resultados por vez. A edição apresenta até 500 pontos do filtro e a prévia até 150. A seleção pode aparecer além desse limite ou fora do filtro. As imagens locais usam URLs temporárias liberadas ao desmontar o componente. Os índices são recalculados quando o rascunho muda. Consulte as [medições da RC1](desempenho.md).

Regiões com `terreno` permitem consultar dados, camadas, marcadores e vínculos. O atlas de Elden Ring conserva os blocos, os parâmetros de terreno e os campos extras. A edição dos dados da região e de seus pontos fica bloqueada. A ordem das regiões e os metadados compartilhados continuam editáveis. Regiões raster do mesmo mapa têm edição própria.

**Validação** abre o registro indicado pelo caminho bruto. A estrutura, a publicação e a comparação usam `validarMapaOficial`, `validarPublicacaoDeGuia` e `conferirRevisaoDeGuia`. Cada chamada oficial informa o primeiro problema. Os filtros de pendências ajudam na busca e a central determina a situação da publicação. Uma edição do mapa publicado exige nova revisão do mapa. O guia tem revisão independente. A revisão original permanece no projeto.

Prepare as imagens em **Mídias** e confira o inventário em **Publicação**. A exportação publicável inclui a fonte do guia, a entrada do catálogo, a fonte do mapa, as imagens locais vinculadas e o relatório. A projeção substitui as referências locais por URLs. O limite de 4 MiB vale para o pacote de mapa em JSON compacto com envelope e quebra de linha. O Base64 permanece na biblioteca interna. A publicação cabe ao mantenedor. Consulte o [processo de contribuição](publicacao.md).

## Aceitação pendente

O roteiro abaixo foi definido na versão original. A [matriz da RC1](matriz-de-aceitacao.md) registra os resultados parciais e as combinações ainda pendentes.

- [ ] Em Farol da Serra, criar um mapa opcional, cancelar e confirmar pontos, renomear, ordenar, duplicar e excluir. Conferir IDs repetidos entre regiões e dependências de entrada.
- [ ] Conferir imagens horizontais, verticais e quadradas, margens, cantos, frações, zoom, arraste, rolagem, escala do monitor, redimensionamento, foco e cancelamento. Repetir com teclado, Full HD e QHD.
- [ ] Conferir conquistas, listas, itens, capítulos, passos relacionados, destinos entre regiões, spoiler e edição aplicável. Seguir links nos dois sentidos. Provocar referências ausentes e duplicadas.
- [ ] Em A Short Hike, preservar etapas legadas e Steam. Atribuir um ID a uma etapa por decisão editorial. Confirmar a independência da revisão do mapa.
- [ ] Em Elden Ring, importar as quatro regiões e comparar o atlas integral após reexportação. Conferir campos desconhecidos, vínculos, imagens vazias e modo de leitura. Repetir com uma região raster sintética adicional.
- [ ] Conferir imagens ausentes, corrompidas, remotas e locais. Comparar os bytes originais. Substituir por imagem menor e por imagem de mesmo tamanho com outro enquadramento. Verificar os limites de 12 MiB, 32 MiB e 40 megapixels.
- [ ] Conferir desfazer, refazer, salvamento concorrente, fechamento, recuperação e histórico. Comparar o rascunho antes e depois de simulação, zoom, filtros e cancelamento.
- [ ] Exercitar a validação de campos, o primeiro diagnóstico, a revisão independente e a exportação com e sem mapa. Conferir limites do pacote, inventário, destinos, colisões, permissões e reimportação.
- [ ] Medir latência, consumo de memória e liberação de recursos com 150, 500, 1.000 e 5.000 marcadores. Alternar regiões, pesquisar e localizar pontos além do limite visível. Repetir com imagens de alta resolução e projetos próximos do limite de armazenamento.

## Verificação da RC.2

Em 760 × 560, a lista de regiões fica ao lado do mapa. O campo **Região ou camada** mantém o nome acessível **Buscar regiões e camadas**. Use a rolagem para centralizar o plano na janela. A busca encontrou o ponto 4999 e a seleção permaneceu visível após limpar o filtro. Os fatores emulados 1, 1,25 e 1,5 produziram a mesma posição perto da borda. Consulte a [matriz da RC.2](matriz-rc2.md).
