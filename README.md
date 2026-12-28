# Casa da Platina Studio

Ferramenta desktop para criar, revisar e exportar guias de platina para a [Casa da Platina](https://github.com/kawan-bastos/casa-da-platina). O Studio é independente, gratuito, offline e licenciado sob a [GNU GPLv3](LICENSE).

## Versão 0.5.0 · Desenvolvimento interno

**Checklist** reúne listas, itens e propriedades em três painéis. Crie objetivos e colecionáveis, escolha as edições aplicáveis e associe conquistas. Pesquise por texto ou ID, filtre por referências ou pendências e reorganize pela alça ou pelos botões. **Adicionar vários itens** apresenta uma prévia com IDs e possíveis repetições antes de incluir o lote em uma única alteração.

O Studio protege a identidade e a lista de origem dos itens importados. Consulte os capítulos, etapas e marcadores vinculados antes de excluir ou transferir itens novos. Os editores compartilham os objetos brutos e o histórico da sessão.

A implementação da 0.5.0 aguarda aceitação. Os testes, a compilação e a execução do aplicativo ficam reservados à etapa oficial de verificação. Consulte os [cenários pendentes](docs/checklist.md#aceitação-pendente).

Crie um rascunho, importe fichas oficiais genéricas com catálogo e mapa, ou continue de um projeto recente. O Studio salva alterações automaticamente, oferece recuperação de rascunhos, protege o fechamento e mantém um histórico local para projetos com destino. Projetos da 0.1.0 abrem no mesmo formato.

Em **Antes de começar**, escreva o aviso inicial, organize recomendações e orientações de acompanhamento e monte o plano de ação opcional. Em **Roteiro**, selecione um capítulo ou etapa, escreva instruções individuais e configure a conferência, os avisos e as referências de mídia. Pesquise no roteiro inteiro e reorganize o conteúdo pelas alças ou pelos botões de ordem.

Associe conquistas, expansões, listas e itens ao roteiro. O Studio preserva etapas antigas sem ID e mantém a cobertura das chaves Steam. O projeto continua no formato 1.

Desfaça e refaça alterações na sessão. O validador oficial indica pendências e verifica a compatibilidade com a revisão importada. Exporte cópias JSON de guias ou rascunhos. Arquivos de formatos legados, instaláveis e desconhecidos ficam disponíveis para consulta e exportação do original.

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
pnpm compilar:web
pnpm testar
pnpm testar:referencias
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo test --manifest-path src-tauri/Cargo.toml --locked
cargo clippy --manifest-path src-tauri/Cargo.toml --locked --all-targets -- -D warnings
```

`pnpm testar:referencias` lê a revisão fixada de um checkout local da Casa da Platina. Consulte [como indicar o checkout](docs/contrato-e-fluxo-editorial.md#verificação-e-atualização-do-contrato).

## Documentação

- [Checklists, colecionáveis e aceitação pendente da 0.5.0](docs/checklist.md)
- [Preparação, roteiro e aceitação da 0.4.0](docs/roteiro.md)
- [Metadados, edições, expansões, conquistas e Steam](docs/editores.md)
- [Arquitetura, formato de projeto e desenvolvimento](docs/arquitetura.md)
- [Salvamento, recuperação, recentes, histórico e atalhos](docs/gerenciamento-de-projetos.md)
- [Contrato oficial, validação e fluxo editorial](docs/contrato-e-fluxo-editorial.md)
- [Roadmap e limites da 0.5.0](docs/roadmap.md)
