# Gerenciamento de projetos locais

## Salvamento

A revisão de um [lote de conquistas](importacao-de-conquistas.md) fica em memória. Ao confirmar, o Studio monta o novo rascunho, verifica o limite de tamanho e entrega o projeto completo à sessão. A importação inclui as referências de mídia, chaves e fontes escolhidas na mesma ação de desfazer. A edição em massa segue a mesma regra. O salvamento automático, a recuperação e a proteção contra alteração externa usam o fluxo normal do projeto.

O Studio tenta gravar 1,5 segundo após a última edição. Se a digitação continuar, faz uma tentativa após até 8 segundos desde a primeira edição pendente. A fila executa uma gravação de cada vez e captura a revisão quando a operação começa. Edições feitas durante a gravação são incluídas na próxima tentativa. O rodapé indica o progresso e a tela do projeto mostra falhas e a ação **Tentar novamente**.

Para um projeto com destino, o salvamento automático grava primeiro a cópia de recuperação, atualiza o arquivo escolhido e remove a cópia de recuperação após a confirmação da escrita. Projetos novos, importados ou recuperados gravam no armazenamento de recuperação até **Salvar projeto** ou **Salvar como** definir um destino. **Salvar como** passa a usar o arquivo escolhido nas gravações seguintes. Se uma gravação automática falhar, a mesma revisão espera uma tentativa manual ou uma nova edição.

Uma interrupção pode perder as mudanças feitas depois da última gravação concluída. Em condições normais, a janela é o tempo de espera do salvamento automático mais o tempo da gravação e de operações anteriores na fila. Diálogos de saída, falhas de escrita, arquivos grandes ou disco lento podem prolongar essa janela. Informações que ainda estavam apenas em memória são perdidas se o processo for interrompido.

## Proteção da gravação

O Rust cria um temporário na pasta de destino e sincroniza seu conteúdo com `sync_all`. No Windows, publica por `MoveFileExW` com `MOVEFILE_WRITE_THROUGH`. A substituição só é habilitada para um destino reconhecido e cuja versão atual tenha sido verificada. O temporário e o destino ficam no mesmo volume. Se a publicação falhar por bloqueio ou falta de permissões, o arquivo anterior permanece disponível. Em plataformas Unix, o Rust usa publicação no mesmo diretório e sincroniza a pasta. A persistência após perda de energia ainda depende do sistema de arquivos, do dispositivo e do seu cache. [Referência de MoveFileExW](https://learn.microsoft.com/windows/win32/api/winbase/nf-winbase-movefileexw)

O Studio guarda os bytes do último arquivo aberto ou publicado e os compara antes de atualizar o destino. Se o arquivo mudar externamente ou desaparecer, a gravação no mesmo destino falha e a cópia de recuperação permanece disponível. Use **Salvar como** para escolher outro destino. A comparação detecta mudanças até a verificação final. Aplicativos externos que gravam no mesmo instante da substituição não participam do bloqueio do Studio.

## Recuperação e fechamento

O Studio procura registros recuperáveis na inicialização e ao retornar ao Início. Cada item informa o nome, a data da cópia e o caminho do arquivo de projeto, quando existe. Registros interrompidos ou inválidos são ignorados individualmente. Se a cópia coincide em bytes com o arquivo de destino, o Studio trata a gravação como concluída.

- **Recuperar projeto** abre uma sessão protegida pela cópia encontrada. Escolha um destino para gravar um arquivo de projeto.
- **Abrir última versão salva** abre o arquivo no caminho registrado. A recuperação continua disponível no Início.
- **Descartar** pede confirmação antes de excluir a cópia de recuperação.

Fechar, trocar de projeto ou fechar a janela aguarda uma gravação em curso. Se a revisão atual ainda estiver apenas em memória, o Studio oferece **Salvar**, **Descartar alterações** ou **Cancelar**. Se ela já tem um arquivo de projeto ou uma cópia de recuperação válida, a saída segue sem confirmação. Uma cópia de recuperação de rascunho continua disponível depois de fechar normalmente.

## Recentes e histórico

O Início guarda até 12 projetos com arquivo de destino. A lista informa se um arquivo está indisponível e permite localizá-lo de novo pelo seletor. Remover uma entrada ou limpar a lista conserva os arquivos no disco. O histórico está disponível no editor depois de escolher um destino.

| Registro | Função |
| --- | --- |
| Arquivo `.platina-studio` | Último estado de trabalho publicado no caminho escolhido pelo autor. |
| Cópia de recuperação | Última revisão gravada no armazenamento privado antes de publicar o projeto ou enquanto o rascunho ainda não tem destino. |
| Snapshot | Versão anterior do projeto, identificada por data e hora. |
| Revisão oficial do guia | Campo editorial do catálogo ou pacote validado pelo contrato oficial. O salvamento local não o incrementa. |

Um salvamento manual captura o estado anterior do arquivo quando o conteúdo muda. No salvamento automático, o Studio captura a versão anterior na primeira atualização e depois com intervalo mínimo de dez minutos por caminho. Cópias consecutivas idênticas são reaproveitadas. O histórico mantém até seis versões por caminho, 24 no total e 512 MiB de registros, removendo as mais antigas ao atingir esses limites. A restauração guarda o conteúdo que está no editor antes de aplicar o snapshot escolhido e tenta gravar a versão restaurada. Ao mover um arquivo, use **Localizar arquivo** para atualizar os recentes. Os snapshots do caminho anterior continuam disponíveis quando se abre um projeto nesse caminho.

## Armazenamento e compatibilidade

Na 0.6.0, a [biblioteca de mídias](midias.md) acompanha o projeto, inclusive em recuperações e snapshots. A remoção de uma imagem sem uso afeta a revisão atual. Cada versão anterior retida contém seus próprios bytes. Os limites do histórico continuam contando o tamanho integral de cada registro.

No Windows, os dados privados ficam em `%LOCALAPPDATA%\com.casadaplatina.studio`, conforme o diretório local de dados do Tauri. `recentes.json` contém a lista de acesso, `recuperacao/` guarda as cópias e `historico/` guarda os snapshots. Uma trava de sistema operacional em `sessao.lock` impede duas instâncias de escrever no mesmo perfil. Os registros privados usam uma linha JSON de metadados seguida do texto integral do projeto. O Desktop funciona com dados locais.

A extensão `.platina-studio` continua com `versaoProjeto: 1` e carrega os projetos da 0.1.0 sem migração. Projetos, recuperações e snapshots preservam os objetos editoriais, inclusive IDs, versões publicadas, referências Steam, catálogo, mapa, campos desconhecidos e ordem dos arrays. O contrato continua fixado em `b6020645d944047829c8f04c8f45bf6b5e5da891`.

## Atalhos no Windows

| Teclas | Ação |
| --- | --- |
| Ctrl + N | Criar novo guia |
| Ctrl + O | Abrir projeto |
| Ctrl + S | Salvar projeto |
| Ctrl + Shift + S | Salvar como |
| Ctrl + W | Fechar projeto |
| Ctrl + Z | Desfazer alteração da sessão |
| Ctrl + Y ou Ctrl + Shift + Z | Refazer alteração da sessão |

Os atalhos respeitam diálogos abertos e a proteção de saída. O histórico de sessão mantém até 100 alterações em memória até fechar o projeto. Uma nova edição após desfazer limpa a fila de refazer. Desfazer e refazer agendam o salvamento automático. Consulte a [aceitação da versão 0.3.0](editores.md#verificação-no-windows).

## Aceitação da versão 0.2.0

| Verificação | Resultado no Windows |
| --- | --- |
| `pnpm testar` | 15 testes aprovados. |
| `pnpm testar:referencias` | 4 testes aprovados, incluindo a reexportação de A Short Hike e Elden Ring após salvar e recuperar os dados. |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked` | 9 testes aprovados, incluindo falha na substituição no Windows, recuperação, recentes e snapshots. |
| TypeScript, build web, formatação Rust e Clippy | Aprovados. |

A conferência interativa usou uma instância Tauri de depuração, perfis separados e arquivos sintéticos. Foram exercitados os diálogos nativos de abrir projeto, importar JSON, salvar, salvar como e selecionar pasta de exportação. Uma falha de gravação induzida preservou o arquivo anterior. O botão de cancelar no fechamento nativo manteve as alterações no editor e foi possível repetir a gravação. A restauração pelo histórico conservou o estado anterior. Um encerramento forçado após gravar a cópia de um rascunho importado foi seguido pela recuperação bem-sucedida no reinício.

O descarte de recuperação e a localização de projetos movidos foram verificados pelos testes automatizados. A aceitação simulou a interrupção do processo. A perda física de energia não foi testada.

## Verificação da RC.2

O ensaio de interrupção encerrou processos de teste durante a recuperação, antes da criação do temporário, após escrita parcial, após escrita completa, antes da substituição e após a publicação. O registro privado incompleto foi limpo ao reiniciar. Temporários no diretório escolhido pelo autor podem permanecer. A sessão usa apenas o arquivo selecionado e as cópias privadas válidas. O teste simulou falha de sincronização separadamente.

No Windows, a cópia recuperada e a última versão salva abriram com seus conteúdos distintos após uma falha de gravação. Seis snapshots de 86 MiB deixaram cinco versões legíveis dentro do teto de 512 MiB. Consulte a [matriz da RC.2](matriz-rc2.md).
