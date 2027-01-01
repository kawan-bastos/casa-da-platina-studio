# Mídias, fontes e créditos na Casa da Platina Studio 0.6.0

O projeto usa o formato 1 e o contrato `b6020645d944047829c8f04c8f45bf6b5e5da891`. Consulte a [matriz da RC1](matriz-de-aceitacao.md) para verificar a cobertura e os limites.

## Biblioteca

O [intercâmbio de informações](importacao-de-informacoes.md) oferece seleção de capa e panorama por destino, revisão da galeria e inclusão de fontes e créditos. A seleção registra URLs na biblioteca. O carregamento remoto exige ação do autor. Identificadores locais dependem da biblioteca do projeto. Prepare os destinos e confira a disponibilidade antes da contribuição.

Abra **Mídias** e escolha **Biblioteca**. A lista reúne as referências ativas do rascunho e os registros cadastrados pelo autor, inclusive imagens sem associação. Busque pelo nome, pelo endereço ou pelo uso. Filtre por tipo, origem, vínculo ou problema. Selecione uma entrada para consultar a prévia, a localização e as utilizações. A lista usa botões com foco de teclado. O painel de propriedades passa para baixo em janelas estreitas.

O índice de `src/editorial/biblioteca.ts` é derivado dos objetos brutos. Uma referência que também aparece nos campos oficiais da base importada recebe a indicação **Importada**. O índice distingue arquivos locais, URLs e identificadores de vídeo. A mesma imagem pode aparecer em vários lugares. Cada uso mostra o caminho no JSON e, quando o Studio oferece um editor, a ação **Editar**.

| Área | Campos consultados |
| --- | --- |
| Catálogo | `ficha.imagem`, `ficha.arte` |
| Ficha | `capa`, `arte`, `capturas[].imagem` |
| Conquistas | `conquistas[].icone` |
| Roteiro | `capitulos[].passos[].foto.imagem`, `capitulos[].passos[].video.video` |
| Mapa | `camadas[].icone`, `regioes[].imagem`, `regioes[].marcadores[].icone` |

O índice também procura ocorrências exatas das referências cadastradas em outros campos. Uma região com terreno plano e imagem vazia usa a cartografia do aplicativo principal. O [editor de mapas](mapas.md) reutiliza a biblioteca para imagens de regiões e ícones.

Para remover uma imagem cadastrada, resolva primeiro todos os usos. A ação fica bloqueada enquanto houver dependências, inclusive em campos adicionais. O domínio recalcula o índice antes de remover. Para referências descobertas no guia, altere a associação no editor correspondente. A remoção de um registro livre retira a cópia da revisão atual. O arquivo original e as versões anteriores retidas conservam seus dados.

## Importação e segurança

**Importar imagem** abre o diálogo nativo. O Rust lê somente o arquivo escolhido, limita a leitura a 12 MiB e confere a extensão, os bytes de identificação e o tamanho. A partir da RC.2, o Studio recusa dimensões excessivas identificáveis no cabeçalho antes de pedir a decodificação e confere novamente o limite de 40 megapixels no WebView. A biblioteca aceita PNG, JPEG, WebP e AVIF com marca principal `avif`. O limite agregado é de 32 MiB de imagens por projeto. Cancelar ou falhar antes da associação deixa a sessão intacta.

Cada importação recebe um identificador próprio, inclusive quando dois arquivos têm o mesmo nome. O Studio conserva os bytes originais, sem recorte ou conversão. A prévia local usa uma URL de objeto temporária, liberada ao sair do componente. A política do Tauri permite `blob:` para imagens e mantém os comandos de seleção e cópia restritos à janela principal.

**Adicionar URL** e **Usar URL** aplicam `ehMidiaDeGuiaOficial`. A política aceita HTTPS com extensão AVIF, WebP, JPG, JPEG ou PNG, sem credenciais nem porta personalizada.

- GitHub Pages em `https://kawan-bastos.github.io/casa-da-platina/midias/`.
- Steam em `shared.fastly.steamstatic.com`, nas pastas `store_item_assets/steam/apps/<appid>/` e `community_assets/images/apps/<appid>/`.
- Exophase em `m.exophase.com`, nas pastas `steam/awards/` e `psn/awards/`.

As referências importadas conservam a grafia original, inclusive consultas e fragmentos. A validação de estrutura funciona offline. **Carregar prévia pela internet** faz uma requisição explícita sem enviar o endereço da página como referência. Uma falha aparece na prévia. A disponibilidade e a autorização de uso dependem de conferência humana.

## Projeto e recuperação

O campo opcional `biblioteca` fica na raiz do arquivo `.platina-studio`. Um registro remoto tem `referencia`. Um registro local contém `referencia` com prefixo `studio:` e identificador aleatório, `nome` e `dados` em base64. O campo opcional `preparadaPara` identifica o guia para o qual o autor preparou a imagem. Os campos editoriais do rascunho usam o identificador local como referência temporária. O conteúdo binário fica exclusivamente na biblioteca do projeto.

O arquivo é autocontido. O autor pode mover ou copiar o projeto e apagar a origem da imagem depois de importar. O Studio lê os projetos antigos sem os campos opcionais. Ao abrir, verifica o formato dos registros, nomes, tamanhos, assinaturas, base64 e unicidade. Uma referência sem registro aparece como ausente. A prévia informa falhas de decodificação.

A importação contextual e a associação formam uma única alteração. A fila de [salvamento e recuperação](gerenciamento-de-projetos.md) grava a biblioteca inteira com o rascunho, inclusive antes da escolha de um destino. **Salvar como**, desfazer, refazer e restaurar usam o mesmo estado. A recuperação e cada snapshot trazem os seus arquivos. A política de retenção do histórico continua aplicável. Uma cópia física salva para revisão permanece no disco após desfazer.

O limite geral de 128 MiB inclui a codificação e os dados editoriais. O base64 aumenta o volume binário em cerca de um terço. Projetos grandes podem demandar mais tempo e memória na gravação. O limite de pixels é conferido após a decodificação inicial. A verificação básica do arquivo não substitui a revisão de conteúdo.

## Capas, galeria, conquistas e roteiro

Em **Informações gerais**, selecione a capa vertical do cartão e a arte panorâmica do destaque. A imagem válida do catálogo tem prioridade. A ficha fornece a alternativa. Cada campo tem seu próprio seletor. Em **Conquistas**, use **Sem ícone** para localizar registros pendentes. Selecionar um ícone altera somente `icone`.

Em **Mídias → Galeria**, adicione capturas, selecione imagens e escreva a descrição de cada cena. Use **Subir** e **Descer** para mudar a ordem. O editor realça referências repetidas, incluindo variantes Steam com tamanhos e consultas diferentes. O diagnóstico da galeria consulta `validarPublicacaoDeGuia` com os demais campos preenchidos em memória para isolar a regra. O painel geral usa o projeto completo. A ficha aceita rascunhos incompletos. A publicação exige pelo menos quatro imagens distintas e `justificativaDasCapturas` para quatro a seis. A meta editorial é sete.

Em **Roteiro**, cada etapa admite uma foto com imagem e descrição. **Remover associação** mantém a descrição para outra imagem. **Remover foto** retira o objeto após confirmação. A alteração de referência conserva os demais campos da foto e da etapa.

**Usar URL** no vídeo aceita links HTTPS do YouTube nas formas `watch`, `youtu.be`, `embed`, `shorts` e `live`. Extrai o ID e os tempos `start`, `t` e `end` em segundos ou em formato como `1h2m3s`. O início padrão é zero. O fim deve ser posterior ao início. Título, canal e resumo são preenchidos pelo autor. O vídeo permanece uma referência de texto, sem reprodução, download ou consulta à API.

## Fontes, créditos e conferência

**Fontes e créditos → Fontes** permite criar, editar, duplicar, reordenar e remover referências. Busque por título, provedor ou endereço. Filtre por conquistas, roteiro, informações do jogo ou fontes sem grupo. `fontes` usa `titulo`, `endereco` HTTPS e os opcionais `provedor` e `grupo`. Endereços equivalentes aparecem destacados, inclusive em grupos diferentes. O Studio mantém cada registro e sua grafia.

**Créditos de mídia** permite editar a lista de textos `creditosDeMidia`. O compositor reúne autor, origem, crédito exigido, atribuição e informações de autorização ou licença em um texto revisável. Somente os campos preenchidos entram na atribuição. O autor pode editar o texto final.

**Conferência editorial** registra `validacao.fontes` e `validacao.jogo` para a ficha. As observações privadas de instruções, mídias e autorização ficam em `conferencia` na raiz do projeto. O painel **Validação** apresenta a análise automática do contrato. O cadastro de uma referência não comprova sua precisão, licença ou disponibilidade.

## Preparação para o GitHub Pages

1. Consulte as utilizações e confira a autorização de cada arquivo.
2. Use **Preparar destino**. O Studio propõe `conteudo/midias/<id>/<nome>-<identificador>.<extensão>` e o endereço correspondente sob a raiz oficial do Pages. O nome usa letras minúsculas, números e hífens. A mudança do ID exige preparar o destino novamente.
3. Use **Salvar cópia da imagem** e escolha a pasta. O nome preparado deve ser mantido. O Rust grava um temporário e publica a cópia com criação exclusiva. A operação recusa colisões e mantém o arquivo existente.
4. Exporte as cópias JSON e entregue as imagens autorizadas ao mantenedor. A projeção resolve os campos de mídia conhecidos e conserva os demais campos brutos. Referências locais sem destino preparado geram um aviso e ficam vazias nas cópias. O projeto preserva as associações.
5. O mantenedor incorpora os arquivos à pasta indicada e confere as referências. A [exportação de contribuição da 0.7.0](publicacao.md) reúne os arquivos utilizados e o relatório.

O publicador do aplicativo principal copia `conteudo/midias/` para `midias/` no artefato do Pages. O Studio conhece os destinos do projeto e detecta colisões locais. A disponibilidade remota, o conteúdo do repositório de publicação e a liberação dos direitos dependem de revisão externa. [Política de mídia](https://github.com/kawan-bastos/casa-da-platina/blob/b6020645d944047829c8f04c8f45bf6b5e5da891/src/midias-dos-guias-oficiais.ts) · [Publicação pelo Pages](https://github.com/kawan-bastos/casa-da-platina/blob/b6020645d944047829c8f04c8f45bf6b5e5da891/docs/publicar-guias-no-github-pages.md)

## Aceitação pendente

O roteiro abaixo foi definido na versão original. A [matriz da RC1](matriz-de-aceitacao.md) registra os resultados parciais e as combinações ainda pendentes.

- [ ] Importar PNG, JPEG, WebP e AVIF pelo diálogo nativo. Cancelar a seleção. Conferir prévia, tamanho, nome e preservação dos originais. Repetir com arquivos homônimos e formatos falsos, vazios, truncados e grandes demais.
- [ ] Abrir um projeto com dados locais corrompidos, identificador repetido ou ausente. Conferir mensagens, proteção dos vínculos e possibilidade de recuperar uma versão anterior.
- [ ] Conferir as três origens permitidas, URLs inválidas, redirecionamentos, ausência de rede e imagens indisponíveis. Observar que a requisição começa somente após a ação de prévia.
- [ ] Selecionar capa e panorama em catálogo e ficha. Conferir prioridade, substituição independente e remoção. Trocar o ícone de uma conquista Steam e comparar ID, descrição e chaves.
- [ ] Adicionar, reordenar, editar e excluir capturas. Conferir repetições e as regras para três, quatro, seis e sete imagens. Salvar a galeria incompleta e continuar em outra seção.
- [ ] Associar, substituir e remover uma foto em etapa sem ID. Conferir a descrição, os campos extras e a preservação do arquivo. Preencher vídeos com URL, ID manual, intervalos válidos e inválidos.
- [ ] Criar, duplicar, pesquisar, filtrar, reordenar e excluir fontes. Comparar endereços repetidos em grupos diferentes. Editar créditos e conferir a separação das notas privadas.
- [ ] Consultar usos em todas as áreas, inclusive mapa e campos adicionais. Tentar remover uma imagem em uso, cancelar, desvincular e remover apenas o registro livre.
- [ ] Importar antes de escolher destino. Conferir salvamento automático, fechamento, recuperação, **Salvar como**, movimentação, remoção externa da origem, desfazer, refazer e restauração de snapshots.
- [ ] Abrir projetos da 0.1.0 à 0.5.0. Importar A Short Hike e Elden Ring. Comparar as cópias JSON com os originais, incluindo campos desconhecidos, ordem, referências, fontes, créditos e revisões.
- [ ] Preparar destinos, mudar o ID do guia, provocar colisões e conferir a cópia individual. Comparar os bytes e os caminhos com a organização do Pages. Conferir avisos de exportação e ausência dos dados binários no JSON editorial.
- [ ] Conferir o fluxo por teclado e a apresentação em Full HD e QHD, inclusive listas longas, seleção, mensagens de erro e navegação pelos diagnósticos.

**Nenhum teste, compilação ou execução do aplicativo foi realizado nesta tarefa, conforme solicitado pelo mantenedor.**

## Verificação da RC.2

O seletor real aceitou PNG, JPEG, WebP e AVIF sintéticos. O PNG de 8000 × 5000 foi usado no mapa, salvo, reaberto, visualizado e exportado com igualdade de bytes. A biblioteca de 32 MiB menos um byte recusou uma imagem adicional. A [matriz da RC.2](matriz-rc2.md) registra os limites e os ensaios restantes.
