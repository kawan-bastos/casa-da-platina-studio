# Casa da Platina Studio

Ferramenta desktop para criar, revisar e exportar guias de platina para a [Casa da Platina](https://github.com/kawan-bastos/casa-da-platina). O Studio é independente, gratuito, offline e licenciado sob a [GNU GPLv3](LICENSE).

## Versão 0.1.0

Crie um rascunho, importe fichas oficiais genéricas, adicione a entrada do catálogo e o mapa, e salve o trabalho em um projeto local. A interface permite editar nome, resumo, descrição e revisão do guia. O Studio mostra o primeiro diagnóstico do contrato e exporta cópias dos dados, inclusive de rascunhos incompletos. Arquivos de formatos legados, instaláveis e desconhecidos ficam disponíveis para consulta e exportação do original.

## Executar no Windows

Use Node.js 24 ou posterior, pnpm 10, Rust estável com o alvo MSVC, Microsoft C++ Build Tools e Microsoft Edge WebView2 atualizado. [Pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/)

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` inicia a janela desktop. `pnpm dev:web` abre a interface para desenvolvimento no navegador, com as operações nativas indisponíveis. Depois de instalar as dependências, o Studio trabalha com arquivos locais.

## Conferir alterações

```powershell
pnpm verificar-tipos
pnpm testar
pnpm testar:referencias
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

`pnpm testar:referencias` lê a revisão fixada de um checkout local da Casa da Platina. Consulte [como indicar o checkout](docs/contrato-e-fluxo-editorial.md#verificação-e-atualização-do-contrato).

## Documentação

- [Arquitetura, formato de projeto e desenvolvimento](docs/arquitetura.md)
- [Contrato oficial, validação e fluxo editorial](docs/contrato-e-fluxo-editorial.md)
- [Roadmap e limites da 0.1.0](docs/roadmap.md)
