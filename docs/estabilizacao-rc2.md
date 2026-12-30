# Casa da Platina Studio · 1.0.0-rc.2

**Decisão em 29/12/2026 · aprovação técnica pendente.** Recomenda-se preparar a RC.3. A RC.2 resolveu as verificações de escrita interrompida, seletores nativos e auditorias de dependências. Ainda faltam configurações físicas de tela, combinações de edição, conferência das demais URLs e ensaios de armazenamento. A [matriz de resolução](matriz-rc2.md) registra o alcance de cada resultado. A decisão de lançamento cabe ao mantenedor.

## Revisões e ambiente

O trabalho começou em `main`, limpa, no commit `194abe6` da [RC.1](estabilizacao-rc1.md). A revisão do código da RC.2 é `d0d133f`. O commit de documentação identifica o fechamento da etapa. O contrato permanece em `b6020645d944047829c8f04c8f45bf6b5e5da891`. O teste de referências comparou os blobs do núcleo com normalização LF. O formato de projeto continua em 1.

Windows, Node 26.15.1, pnpm 10.34.9, Rust 1.100.1, WebView2 159. Os ensaios interativos usaram projetos sintéticos e perfis isolados em debug. O release foi conferido até a tela inicial. O checkout principal estava limpo na revisão `db95ca5c66ca1177621b258c3d4fe0d2cbc1e6df` antes e depois da integração.

## Resultados automatizados

| Verificação | Linha de base RC.2 | Resultado final |
| --- | ---: | ---: |
| `pnpm testar` | 77 | 79 |
| `pnpm testar:referencias` | 10 | 10 |
| `cargo test --manifest-path src-tauri/Cargo.toml --locked --offline -- --nocapture` | 17 | 21 |
| Total | 104 | 110 |

As duas execuções completas tiveram zero falhas, cancelamentos ou testes ignorados. A linha de base reproduziu a RC.1. Os seis testes adicionais cobrem dimensões de mídias, limites de pacote, interrupção da gravação, falha de sincronização, interrupção da contribuição e retenção por bytes. As tentativas intermediárias incluíram erros de compilação dos novos testes, uso de caminho relativo no processo filho e um mapa de teste sem regiões. Foram corrigidos e repetidos. Os ensaios manuais e de interface ficam fora da contagem.

Os comandos abaixo passaram. Os builds locais usaram os arquivos de bloqueio do projeto e geraram executáveis sem instalador ou assinatura. O build web final teve 88 módulos, 495,53 kB de JavaScript e 31,66 kB de CSS.

```powershell
pnpm verificar-tipos
pnpm compilar:web
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo check --manifest-path src-tauri/Cargo.toml --locked --offline
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --offline --all-targets -- -D warnings
pnpm exec tauri build --debug --no-bundle
pnpm exec tauri build --no-bundle
pnpm audit --json
pnpm audit --prod --json
& .verificacao/rc2-tools/bin/cargo-audit.exe audit --db .verificacao/rc2-rustsec --no-fetch --file src-tauri/Cargo.lock
```

O [relatório de segurança](seguranca.md) detalha os resultados das consultas e a revisão da base RustSec. O npm retornou zero avisos em 133 dependências e RustSec retornou zero correspondências em 389. A ferramenta Rust foi instalada localmente com `cargo install cargo-audit --locked --root .verificacao/rc2-tools --target-dir .verificacao/rc2-target`. A base foi obtida com `git clone --depth 1 https://github.com/RustSec/advisory-db.git .verificacao/rc2-rustsec` e atualizada com `git -C .verificacao/rc2-rustsec pull --ff-only`.

## Correções e incidentes

| Gravidade | Problema, efeito e causa | Correção e verificação |
| --- | --- | --- |
| Alta | O limite de pixels era conferido depois da alocação. Uma imagem local com dimensões excessivas podia exigir memória antes da recusa. | `ec80d8a` antecipa a validação de cabeçalhos reconhecidos. O teste de mídia e o desktop confirmaram a fronteira de 40 MP e os excessos. |
| Média | Em 760 × 560, a largura mínima de 340 px empurrava o plano para baixo da lista. A dica da busca ficava truncada. | `f6d0cfd` reduz a largura mínima para 280 px em janelas estreitas e abrevia a dica. A comparação entre `telas-2` e `telas-final` mostra os controles e a imagem ao lado da lista. |
| Alta · ensaio | Em uma tentativa inicial da RC.1, a automação Win32 alterou o campo de nome sem atualizar a seleção interna do diálogo. O Windows gravou o projeto sintético de 1.466 bytes na pasta `conteudo` da Casa da Platina. | O registro da sessão, título, tamanho e horário confirmaram a origem. O arquivo foi movido para `.verificacao/rc2/farol-ui/ensaio-recolhido.platina-studio`. A automação passou a digitar no controle real e verificar o arquivo escolhido. O checkout vizinho voltou ao estado limpo. |

Dois problemas do produto foram corrigidos. Nenhum defeito crítico foi reproduzido nas verificações executadas. O incidente de automação é registrado separadamente. A revisão automática também recusou uma execução por limite de uso. O ensaio foi retomado após a renovação do acesso. Os arquivos de teste e de medição ficam fora do Git.

## Escrita e recuperação

O Rust sincroniza o temporário antes da publicação. O teste `d511daf` encerra o processo filho com código 73 em seis pontos determinísticos. Na recuperação parcial, a cópia anterior continuou legível. Nos quatro cortes antes de publicar o projeto, o destino conservou o conteúdo antigo e o rascunho novo estava disponível. Depois da substituição, a cópia idêntica foi retirada ao reiniciar. O histórico permitiu restaurar a versão anterior. A falha de sincronização foi simulada antes de chamar `sync_all`. O teste de contribuição preservou o marcador de incompletude e criou outra pasta na nova tentativa.

No desktop, um processo encerrado após gravar o rascunho foi reiniciado com um registro inválido e um temporário incompleto. O Studio recuperou a edição, detectou uma alteração externa e preservou o destino somente leitura. O autor pôde abrir a última versão salva ou recuperar as alterações locais. O teste de retenção `9c5a224` confirmou a remoção da versão mais antiga ao ultrapassar 512 MiB. Esses resultados cobrem interrupção do processo e falhas controladas de escrita. A persistência após perda física de energia depende do sistema de arquivos e do dispositivo.

## Desktop, mídias e rede

O WebView2 recebeu ações de teclado e ponteiro. A automação Win32 digitou nos diálogos reais e acionou os botões de confirmação ou cancelamento. A abertura, a importação dos três JSONs, o salvamento, a localização de um projeto movido, a importação de imagens e as duas exportações passaram. A recusa de sobrescrita preservou os bytes. Foram testados arquivo ausente, extensão errada, JSON inválido, caminho de 253 caracteres, espaços e acentos.

Farol da Serra foi criado, editado, validado, salvo, reaberto, simulado e exportado. O ensaio repetiu o percurso com proxy indisponível exclusivo do WebView2. A sonda retornou `ERR_PROXY_CONNECTION_FAILED` e o fluxo de autoria registrou zero requisições HTTPS posteriores. A simulação preservou os bytes do projeto. A biblioteca foi testada com respostas controladas para DNS, interrupção, 404, conteúdo inválido e redirecionamentos. O clique do autor iniciou cada carregamento. Uma captura oficial de A Short Hike foi carregada da Steam com HTTP 200 e largura de 1920 px. A conferência editorial permaneceu pendente. A disponibilidade externa e a confirmação editorial continuam independentes.

O PNG sintético de 40 MP foi exibido na biblioteca, no mapa e na prévia e exportado com os bytes intactos. O projeto movido foi reaberto após remover uma cópia externa do PNG. A restauração e a recuperação em novo destino conservaram os bytes. A primeira comparação pelo executor excedeu a memória disponível para a diferença entre buffers. A repetição usou comparação direta após aguardar o fim da operação. A verificação `5e32d84` cobriu os limites de 4 MiB do mapa e da entrada de catálogo. Os tempos e as amostras de memória estão em [desempenho](desempenho.md).

## Compatibilidade

O publicador foi executado em uma cópia extraída dos blobs Git da Casa da Platina. A Short Hike e Elden Ring foram reexportados intactos e depois com descrição editada e revisão 2.0.0. Os leitores conferiram o catálogo, as fichas, os mapas e as nove edições dos três guias. As quatro imagens de Farol coincidiram com as originais. A suíte de referências verificou identificadores, campos desconhecidos, passos sem ID, chaves Steam e cartografia em blocos. A interface da Casa da Platina foi exercitada na RC.1. Nesta etapa a integração cobriu o publicador e os leitores.

## Interface e verificações físicas

A revisão das 64 capturas da RC.1 usou oito folhas de contato. A hierarquia, os estados de validação e o contraste dos textos principais foram preservados. Os painéis estreitos exigem rolagem. O teste novo percorreu 12 seções e a prévia em seis dimensões. O monitor físico informou 2560 × 1440 a 100%, com área interna maximizada de 2560 × 1369. Full HD, 1366 × 768, 760 × 560 e os fatores 1,25 e 1,5 foram emulados. A prévia apresentou zero excesso horizontal. A mesma posição perto da borda resultou em X e Y de 2,3374 pixels nos três fatores emulados. O cancelamento preservou o arquivo.

Para completar a aceitação física, o mantenedor pode usar uma cópia do projeto sintético incluído nas evidências.

1. Abra o debug em uma pasta de dados isolada. Registre a resolução e a escala atuais do Windows. Use Full HD e QHD nas configurações disponíveis a 100%, 125% e 150%. Restaure a configuração inicial ao concluir.
2. Maximize a janela e percorra Início, recentes, as 12 seções e a prévia. Teste Tab, Shift+Tab, Esc, Ctrl+S, Ctrl+Z e Ctrl+Shift+Z. Verifique foco, legibilidade, controles recortados e rolagem. Repita em janela menor.
3. Em Mapas, selecione Lente, use Localizar, Ajustar, zoom e arraste. Redimensione durante o arraste. Reposicione perto das bordas, clique na margem e cancele com Esc. Compare o arquivo com a cópia inicial. A posição original é X 320 e Y 180.
4. Registre resolução física, escala, tamanho da janela, ações e resultado. Anexe uma captura por combinação e a descrição de qualquer falha. Em ambiente com rede autorizada, repita o carregamento explícito de uma mídia oficial e confira se o estado editorial permanece pendente.

## Evidências e execução

Os logs, roteiros e capturas ficam em `.verificacao/rc2`. O arquivo `.verificacao/rc2.zip` inclui 83 capturas selecionadas, logs filtrados, roteiros, o projeto sintético e a contribuição. As capturas de seletores com caminhos pessoais ficaram fora do pacote. Os comandos de ensaio usam o diretório raiz do Studio. Cada execução deve receber uma nova pasta. A automação de diálogos depende de uma sessão interativa do Windows. A versão release usa o armazenamento habitual do aplicativo.

```powershell
node --expose-gc .verificacao/rc2-escala.mjs
node .verificacao/rc2/imagens.mjs
node .verificacao/rc2/telas.mjs rc2/telas-novo debug
node .verificacao/rc2/recuperacao.mjs rc2/recuperacao-nova debug
node .verificacao/rc2/midias.mjs rc2/midias-novas debug
node .verificacao/rc2/rede.mjs rc2/rede-nova debug
node .verificacao/rc2/grande.mjs rc2/grande-novo debug
node .verificacao/rc2/remota.mjs rc2/remota-nova debug
node .verificacao/rc2-integracao.mjs rc2/farol-rc2
```

Para execução manual, use `& .\src-tauri\target\debug\casa-da-platina-studio.exe` ou `& .\src-tauri\target\release\casa-da-platina-studio.exe`. O [README](../README.md) documenta os pré-requisitos e a configuração do perfil de teste. A [matriz](matriz-rc2.md) mantém as pendências restantes. A RC.2 permanece sem aprovação técnica integral.
