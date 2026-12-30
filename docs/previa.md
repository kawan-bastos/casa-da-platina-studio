# Prévia interativa do Studio · 0.8.0 e 0.9.0

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Da edição à simulação

Crie ou importe uma ficha genérica e escolha **Pré-visualizar guia**. O Studio abre um diálogo sobre o editor, com o conteúdo atual da sessão, inclusive alterações ainda em memória. **Voltar à edição** e Esc fecham o diálogo. O editor permanece montado para conservar o formulário, a seleção e a posição de rolagem. Uma ação de correção fecha a prévia e encaminha o autor ao campo responsável.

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
