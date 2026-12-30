# Visualização editorial e prévia interna

## Visualizar na Casa da Platina

Na beta 0.11.0-beta.1, a visualização principal usa a ficha genérica da Casa da Platina. Durante a produção do guia de Sekiro, as diferenças de navegação e apresentação da prévia independente dificultaram a revisão. O modo editorial compartilha os componentes, os estilos e a navegação do aplicativo principal.

1. Abra um guia editável no Studio para Windows e clique em **Visualizar na Casa da Platina**.
2. Na primeira abertura, escolha o arquivo `.exe` local da Casa da Platina que inclui o protocolo editorial 1 com os limites ampliados. O Studio guarda o caminho após receber a resposta de abertura. **Trocar executável** permite selecionar outra versão e abrir o mesmo rascunho.
3. Consulte a ficha e volte ao Studio. O editor conserva a seleção e os formulários. O salvamento automático segue sua programação habitual.
4. Para consultar alterações posteriores, clique novamente. Cada pedido cria uma janela com o conteúdo do momento do clique e uma simulação nova. Use **Sair da prévia** ou feche a janela editorial para encerrar essa instância.

O pedido usa a sessão atual, inclusive alterações ainda em memória. A publicação e o cadastro no catálogo são etapas independentes. O modo editorial mantém em memória a edição escolhida, o progresso, os desbloqueios, os spoilers e as marcações de listas e mapas. A instância normal da Casa da Platina mantém seu próprio perfil.

### Rascunhos e limites

O aplicativo principal fornece textos provisórios para campos em elaboração. O Studio omite na cópia as linhas vazias, as capturas e fotos sem imagem, as fontes sem título ou endereço válido, os vídeos pendentes e os vínculos Steam sem AppID válido ou chaves preenchidas. Dificuldade e tempo são enviados juntos quando completos. A visualização conserva IDs e vínculos entre edições, expansões, capítulos, passos, conquistas, listas, itens e marcadores.

O mapa acompanha a ficha quando há camadas, regiões com dimensões e imagens ou terrenos e uma lista de marcadores por região. O Studio avisa quando a estrutura ainda está incompleta. Marcadores sem título ou descrição recebem textos provisórios. A Casa da Platina verifica os vínculos, os limites e a correspondência entre a imagem local e as dimensões da região.

Durante a autoria de Sekiro, a conversão de imagens para PNG elevou o volume da visualização acima do teto anterior. A versão 0.11.1-beta.1 amplia provisoriamente os limites para **16 MiB por PNG e 64 MiB no conjunto**. O Studio calcula o tamanho dos bytes de cada PNG a partir do Base64, descontando o preenchimento. A conversão em memória preserva a resolução, as imagens da biblioteca e as coordenadas do mapa. A biblioteca continua limitada a 12 MiB por imagem e 32 MiB no total.

O pedido completo admite **96 MiB em UTF-8**, incluindo o JSON compacto e as imagens em Base64. Os 64 MiB de PNGs ocupam cerca de 85,34 MiB em Base64. O restante comporta o catálogo e a ficha de até 1 MiB cada, o mapa de até 4 MiB e o envelope com os identificadores das imagens.

O protocolo admite até 256 imagens locais, com 8.192 pixels por lado e 32 milhões de pixels no conjunto. Uma região pode ter até 32.768 unidades por lado. Cada texto admite 32.768 unidades UTF-16, cada lista admite 10.000 entradas e cada seção admite 16 níveis. As mídias externas usam as origens HTTPS oficiais e dependem da conexão.

### Compatibilidade do executável

As duas versões da Casa da Platina usam o protocolo 1. A resposta de abertura informa a versão do protocolo. Os executáveis anteriores ainda aceitam até 8 MiB por PNG, 24 MiB no conjunto e 40 MiB por pedido. Se a resposta `tamanho_excedido` indicar um desses limites em `/` ou `/midias/<id>`, o Studio orienta o uso de **Trocar executável** para selecionar a versão atualizada. O diagnóstico tem prioridade quando o aplicativo fecha a entrada durante o envio. Os erros de dimensões, pixels e tamanho das seções mantêm a mensagem específica.

IDs duplicados, âncoras em conflito, referências inexistentes e dados incompatíveis podem impedir a abertura. O Studio mostra o diagnóstico devolvido pelo aplicativo, incluindo o caminho do campo. Se o executável foi movido, removido ou é incompatível, use **Trocar executável**. Uma versão antiga pode abrir a janela normal e deixar o pedido sem resposta. O Studio encerra a espera após 30 segundos.

Consulte o [protocolo editorial da Casa da Platina](https://github.com/kawan-bastos/casa-da-platina/blob/main/docs/visualizacao-editorial-studio.md) e a [arquitetura do Studio](arquitetura.md).

## Prévia interna · 0.8.0 e 0.9.0

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Da edição à simulação

Crie ou importe uma ficha genérica e escolha **Prévia interna**. O Studio abre um diálogo sobre o editor, com o conteúdo atual da sessão, inclusive alterações ainda em memória. **Voltar à edição** e Esc fecham o diálogo. O editor permanece montado para conservar o formulário, a seleção e a posição de rolagem. Uma ação de correção fecha a prévia e encaminha o autor ao campo responsável.

O diálogo acompanha a sessão do projeto. A navegação e as marcações ficam em memória. O salvamento automático continua tratando as alterações editoriais pendentes. A prévia recebe os dados do projeto, o índice de mídias e os diagnósticos. A interface de simulação possui apenas ações de navegação, marcação, reinício e retorno ao editor. O histórico, a recuperação, as conferências, as versões e a exportação usam o fluxo editorial existente.

## Projeção de apresentação

`src/editorial/previa.ts` lê `rascunho.guia.ficha`, o catálogo e o mapa. A projeção mantém referências aos objetos brutos e os caminhos com os índices originais. O módulo reutiliza os seletores de edição, as chaves temporárias do roteiro e o índice de referências do checklist. A biblioteca fornece o índice de imagens. A [projeção de exportação](midias.md) continua responsável pelos destinos de publicação.

A ficha pode ser aberta antes da validação completa. Registros inválidos em coleções ficam sinalizados na área **Validação**. Os blocos disponíveis continuam acessíveis. IDs repetidos ou inválidos ficam fora dos índices de destino. As etapas antigas usam a chave de sessão do editor, inclusive nos vínculos de retorno do checklist. A chave nunca entra no documento.

Ao abrir a prévia, a primeira edição válida fornece o contexto inicial. O seletor usa o rótulo cadastrado e identifica a edição pelo ID. Sem uma edição válida, a ficha oferece os dados gerais e os registros comuns sem restrição de edição. A cobertura de conquistas e listas segue o campo `edicoes`. Expansões aparecem no índice quando possuem objetivos aplicáveis.

## Ficha e navegação

- **Visão geral** apresenta nome, plataformas, resumo, arte panorâmica e capa vertical. O catálogo tem precedência por imagem. A galeria mostra uma captura por vez. A ficha reúne informações do jogo, estimativas, perdíveis, progresso do jogo base, expansões, fontes e histórico disponível.
- **Conquistas** oferece pesquisa por título e descrição, seleção da lista e filtro de situação. A edição define a apresentação de graus do PlayStation, Gamerscore do Xbox e chaves cadastradas da Steam. Os cartões permitem simular o desbloqueio. O progresso do jogo base exclui a platina e as expansões.
- **Guia de Platina** abre em **Antes de começar**. A preparação apresenta aviso, decisões, ordem recomendada e orientações de acompanhamento. Na ausência de plano, a ordem usa até três capítulos com os locais informados.
- **Roteiro** permite escolher um capítulo, marcar o capítulo atual e abrir etapas. Cada etapa reúne instruções, avisos, conferência, mídia e vínculos. A conquista aparece na última etapa explicitamente vinculada. O primeiro passo referenciado fornece o destino inicial da conquista. As instruções associadas seguem a ordem do roteiro.
- **Jogo base** e expansões apresentam os objetivos e a seção **Como conseguir**. Os vínculos levam ao roteiro, às listas e aos pontos do mapa. O acesso direto a uma conquista permite consultar seus detalhes.
- **Checklist** apresenta grupos recolhíveis, colecionáveis, progresso por lista, busca e filtro de pendentes. Os itens levam às etapas e aos marcadores relacionados. A busca inclui o local dos capítulos associados à lista.
- **Fontes e validação** reúne referências, textos de validação e créditos da ficha. Os dados privados da conferência editorial ficam no editor.
- **Mapa interativo** aparece com um mapa importado ou anunciado no catálogo. O autor pode escolher regiões, filtrar camadas, buscar pontos, conferir coordenadas, marcar conclusões e seguir vínculos.

Um destino ausente mantém o autor na seção de origem. **Ver diagnóstico** leva ao registro pelo fluxo de correção da 0.7.0. A barra superior reúne os avisos e erros do projeto e as ocorrências detectadas durante a leitura da ficha. **Abrir Validação** dá acesso à análise completa. Falhas de renderização têm uma mensagem própria, separada dos problemas editoriais.

## Progresso e spoilers

Cada edição possui sua seleção, capítulo atual, conquistas desbloqueadas, itens e pontos concluídos e preferências de spoilers. A troca de edição recupera seu estado. Ao reabrir a prévia após editar, o Studio reconcilia as marcações com os IDs disponíveis e descarta as referências que perderam validade. **Reiniciar simulação** limpa todas as edições da sessão. A troca de projeto encerra a simulação anterior.

A aba **Conquistas** começa com **Ocultar spoilers** ativo. A ficha agrupa as conquistas ocultas em uma contagem por lista. A pesquisa exclui as ocultas enquanto essa opção estiver ativa. O controle da aba funciona separadamente do seletor do guia.

No guia e no mapa, **Sem spoilers** oculta detalhes condicionais. **Com base no progresso** usa a posição do capítulo marcado na ordem editorial. Consultar outro capítulo preserva o marco de progresso. **Completo** libera esses detalhes. No guia, desbloquear uma conquista ou acessar seu cartão por um vínculo direto também revela seus detalhes. O mapa usa o capítulo de `spoiler.revelar_na_etapa`. Avisos do roteiro são texto editorial visível no capítulo ou na etapa.

## Mídias e segurança

Imagens locais são resolvidas pela referência do projeto, inclusive sem destino preparado. A prévia cria uma URL de objeto ao aproximar a imagem da área visível e libera a URL ao desmontar a imagem. O renderizador trabalha com os dados da biblioteca em memória. A preparação para publicação continua disponível em **Mídias**.

Uma imagem remota precisa passar pela política de origens do Studio e receber uma ação explícita em **Carregar pela internet**. A falha de conexão mantém o texto disponível. Links de fontes usam endereços HTTPS validados. A referência de vídeo mostra título, canal, ID, resumo e tempos quando disponíveis. **Abrir no YouTube** usa o ID validado e o início do trecho. O fim fica visível para conferência. A prévia não incorpora players nem baixa vídeos.

O Studio apresenta os textos como conteúdo React e usa a biblioteca local para resolver arquivos. A simulação dispensa instalação da Casa da Platina, contas, banco de dados de jogadores e catálogo remoto.

## Mapas e diferenças de apresentação

Na 0.9.0, a prévia raster compartilha o enquadramento e a navegação com o [editor de mapas](mapas.md). A sobreposição apresenta até 150 pontos do filtro e inclui a seleção mesmo fora da amostra. A lista permite consultar os demais. **Conferir na prévia** abre o marcador a partir do editor. Em Elden Ring, a prévia apresenta a fonte do terreno, dimensões, níveis de zoom, camadas e pontos com vínculos. A renderização dos blocos permanece no aplicativo principal.

O renderizador do Studio é independente. A comparação considera a [interface dos guias](https://github.com/kawan-bastos/casa-da-platina/blob/b6020645d944047829c8f04c8f45bf6b5e5da891/docs/interface-dos-guias.md) e o [padrão editorial](https://github.com/kawan-bastos/casa-da-platina/blob/b6020645d944047829c8f04c8f45bf6b5e5da891/docs/padrao-dos-guias.md). A ficha usa exclusivamente o conteúdo do rascunho. Complementos embutidos no aplicativo principal, como associações específicas de A Short Hike, requisitos de sistema, dados de conta e integração Steam ficam fora da simulação. A seleção de edição está na barra do Studio e o desbloqueio usa controles editoriais. A galeria, os cartões, a preparação e o mapa têm apresentação própria. A [comparação da RC1](estabilizacao-rc1.md) documenta as diferenças observadas.

## Desempenho

A projeção e o contexto são memoizados durante a consulta. O roteiro monta um capítulo por vez, com até 40 etapas por página. A expansão de uma etapa monta o conteúdo e suas imagens. Cartões, itens e pontos usam lotes de 40 em **Mostrar mais**. A busca considera o conjunto inteiro. As marcações usam conjuntos de IDs. A troca de seção desmonta as mídias daquela área. Consulte as [medições da RC1](desempenho.md).

## Aceitação pendente

O roteiro abaixo foi definido na versão original. A [matriz da RC1](matriz-de-aceitacao.md) registra os resultados parciais e as combinações ainda pendentes.

| Cenário | Conferência esperada |
| --- | --- |
| Farol da Serra e rascunho novo | Abrir um guia completo, uma ficha sem edição e dados parcialmente inválidos. Conferir campos ausentes, IDs duplicados e referências quebradas. Abrir o diagnóstico, corrigir e reabrir. |
| Alternância | Editar uma etapa, abrir a prévia, voltar com Esc e conferir seção, seleção, foco e rolagem. Alterar um vínculo e verificar o novo destino. Remover um item marcado e conferir a remoção da marca. |
| A Short Hike | Conferir as 16 etapas sem ID, a ordem, os avisos, a preparação, os vídeos, os colecionáveis e os vínculos. Alternar Steam, Xbox e PS4. Comparar a ficha com o aplicativo principal e registrar diferenças dos complementos locais. |
| Elden Ring | Alternar Steam, Xbox, PS4 e PS5. Conferir cobertura, platina, graus, Gamerscore, chaves Steam, listas e expansões aplicáveis. Testar o primeiro passo e o último passo associado, regiões, camadas e vínculos do atlas. |
| Simulação | Marcar capítulo, desbloquear conquistas e concluir itens e pontos. Trocar edição, voltar e reiniciar. Abrir outro projeto. Comparar JSON, revisões, conferências, histórico, fila de gravação e exportação antes e depois. |
| Spoilers | Comparar contagens, busca e filtros com ocultação ativa. Alternar os três modos antes e depois do capítulo de revelação. Conferir o acesso direto, o desbloqueio e os textos dos marcadores. |
| Mídias e conectividade | Conferir precedência da capa e da arte, imagem local sem destino, arquivo ausente, URL inválida e acesso offline. Confirmar ausência de tráfego automático. Verificar galeria, ícones, fotos, vídeos e liberação de URLs temporárias. |
| Raster | Importar uma região com pontos nos cantos e no centro. Conferir proporções, camadas, coordenadas, marcações e destinos. Comparar o mapa original após a consulta. |
| Escala | Usar centenas de conquistas, mais de mil etapas, listas extensas, várias edições e uma biblioteca próxima de 32 MiB. Medir abertura, busca, troca de capítulo, memória após repetidas aberturas e liberação de recursos. |
| Teclado e apresentação | Conferir Tab, Shift+Tab, Enter, Espaço, Esc, foco após vínculos e legibilidade em Full HD e QHD. Comparar a hierarquia, o espaçamento e a apresentação com a ficha oficial na mesma largura. |

## Verificação da RC.2

O ensaio offline de Farol da Serra percorreu conquistas, roteiro, checklist e mapa, alternou as edições e reiniciou a simulação. O projeto permaneceu idêntico em bytes. A prévia raster exibiu a imagem local de 40 MP depois de reabrir o projeto. O carregamento remoto controlado foi exercitado na biblioteca. Consulte a [matriz da RC.2](matriz-rc2.md).
