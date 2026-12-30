# Segurança · 1.0.0-rc.1

A revisão cobriu o Studio e seus arquivos locais em perfil isolado. Foram usados rascunhos sintéticos, cópias em memória das referências e arquivos temporários. A análise combinou inspeção de código, testes de regressão e ensaios de interface. A cobertura de dependências, permissões do sistema de arquivos e conectividade é parcial.

## Problemas corrigidos

**Alta · Confirmações.** O plugin de diálogos 2.9.0 instala `window.confirm` assíncrono. A interface tratava o objeto retornado como uma autorização imediata. O WebView2 registrou `dialog.message not allowed` durante exportações, que mesmo assim prosseguiram. O problema também alcançava exclusões e alterações de vínculos. O commit e2d27c6 usa o diálogo modal do Studio e aguarda a decisão. Esc, Cancelar e o fechamento da janela resolvem a solicitação com recusa. O teste `confirmar.mjs` conferiu a preservação de dados ao cancelar, a restauração de snapshot, a exclusão seguida de desfazer e a contagem de pastas antes e depois da exportação. `referencias.mjs` repetiu a operação para os dois guias sem exceções de permissão.

**Média · Imagem truncada.** O Rust verificava o comprimento declarado no RIFF, mas o TypeScript aceitava apenas a assinatura e a marca WebP. Uma biblioteca editada externamente podia abrir e falhar na exportação. O commit 768fcc3 acrescenta a conferência de tamanho. O teste em `midias.test.mjs` falhou antes e passou depois para inclusão e reabertura.

## Limites e controles

| Superfície | Evidência | Limite da verificação |
| --- | --- | --- |
| Entrada | O Rust lê até 16 MiB por fonte e 128 MiB por projeto, com UTF-8. `projeto.test.mjs` cobre formatos desconhecidos, dados inválidos, campos especiais, números grandes e leitura de legados. | JSON com chaves repetidas segue o comportamento do parser. O limite de bytes não limita a quantidade de objetos em memória. |
| Imagens | Assinaturas, extensão, Base64 canônico, nomes e IDs são conferidos. Testes cobrem 12 MiB por imagem e 32 MiB por biblioteca. A decodificação no WebView verifica 40 megapixels. | Assinatura é uma verificação parcial. Projetos externos podem conter imagens que só falham na decodificação. O limite de pixels é posterior à alocação. |
| Destinos | O Rust vincula a escrita à sessão, valida extensão, canonicaliza a pasta, recusa arquivos simbólicos e protege o armazenamento privado. Testes cobrem nomes inválidos, destino ausente, colisões, bloqueio de instância e alteração externa. | Não houve teste físico de junctions, reparse points, compartilhamentos, fluxos alternativos ou troca simultânea da pasta. A verificação do arquivo não elimina a janela entre comparação e substituição. |
| Exportação | Pastas exclusivas, criação exclusiva de arquivos, marcador de incompletude e nomes restritos. Asserções cobrem caminhos inválidos, imagens ausentes, duplicações, URLs temporárias e referências locais. | O detector de dados privados é heurístico. Campos futuros, consultas de URLs e metadados binários precisam de revisão humana. |
| IPC e CSP | A capability `projetos-locais` restringe os comandos à janela principal. Produção permite imagens próprias, blob e três origens HTTPS, bloqueia objetos e frames. O modo de desenvolvimento adiciona inline e WebSocket local. | O ensaio de interface substituiu só os seletores de caminho. A inspeção de permissões não substitui testes com o seletor real. |
| Mídias e fontes | A prévia exigiu ação explícita e o registro de rede não mostrou requisições HTTPS automáticas nos dois guias. Links usam HTTPS e isolamento da janela de origem. Os vídeos são referências. | Falta conferir redirecionamentos e falhas de rede externas. O domínio permitido não assegura a legitimidade do conteúdo. |
| Recuperação | O teste encerrou o processo após gravar, recuperou o rascunho e preservou uma edição externa. Os arquivos privados armazenam dados e mídias completos. | Perda de energia, disco cheio e acesso físico ao perfil ficaram fora do ensaio. |

## Dependências

A instalação congelada funcionou offline. A consulta `pnpm audit --json` falhou com `ENOTFOUND registry.npmjs.org`. `cargo-audit` estava indisponível. A verificação pontual do Vite encontrou a versão 7.3.8, indicada como corrigida no aviso de execução remota por servidor de desenvolvimento exposto. A configuração local escuta em 127.0.0.1. A revisão completa das dependências diretas e transitivas continua bloqueada. [Aviso do Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)

As versões conferidas incluem React e React DOM 19.3.1, TypeScript 5.9.3, Tauri 2.13.1, API 2.13.0, plugin de diálogos 2.9.0, serde_json 1.0.157 e tempfile 3.27.0. Os arquivos de bloqueio foram preservados, exceto pela versão do pacote local.

## RC.2 · Auditoria de 29/12/2026

O pnpm 10.34.9 consultou `https://registry.npmjs.org/` com o lockfile do projeto. `pnpm audit --json` retornou 133 dependências. `pnpm audit --prod --json` retornou cinco. Ambas as consultas retornaram zero avisos em todas as gravidades. O relatório global inclui produção, desenvolvimento e transitivas. O pnpm não separou a contagem de desenvolvimento nos metadados. Os resultados estão em `final-audit-js.json` e `final-audit-prod.json`.

O cargo-audit 0.23.0 foi compilado em `.verificacao/rc2-tools`. A base RustSec em `.verificacao/rc2-rustsec` foi atualizada para `55fbfd28e673c42dbf029e5ad0271f8b8c68d22f`. A varredura final de 389 dependências do Cargo.lock contra 1.711 avisos terminou com código zero e sem correspondências. A primeira consulta teve erro no bloqueio do índice local. Uma tentativa com cache vazio não conseguiu conferir versões retiradas. A execução final com o índice habitual terminou sem esses avisos. Os logs são `base-audit-rust.log`, `final-audit-rust.json` e `rc2-audit-rust.log`. Nenhuma atualização de dependência foi indicada pelos resultados. [RustSec](https://github.com/RustSec/advisory-db/tree/55fbfd28e673c42dbf029e5ad0271f8b8c68d22f)

A pré-validação de imagens locais identifica dimensões em IHDR, quadros JPEG, VP8, VP8L, VP8X e caixas ispe de AVIF. O WebView continua responsável pela decodificação e pela verificação final. Cabeçalhos incomuns, imagens remotas e conteúdo inválido com assinaturas válidas ainda podem exigir alocação. O teste de rede interceptou respostas HTTPS. Em uma resposta 302, a origem permitida carregou e o destino externo foi bloqueado pela política de conteúdo.

O teste de arquivo somente leitura preservou os bytes anteriores. A verificação de versão protege até a comparação final. Permanecem os riscos de alterações concorrentes, destinos especiais e perda física de energia descritos na [matriz da RC.2](matriz-rc2.md).
