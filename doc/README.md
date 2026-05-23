# Documentação — Front-end Consultas Médicas

Esta pasta concentra a documentação técnica do front-end. O
[`README.md` da raiz](../README.md) é a porta de entrada; aqui está o detalhamento
por tema.

## Documentos

| Documento | Para quê serve |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Estrutura de pastas, bootstrap, roteamento em dois layouts, camada de serviços, `shared/` e tema |
| [FEATURES.md](FEATURES.md) | Catálogo das telas por domínio (médicos, pacientes, consultas, usuários) e matriz de permissões |
| [SECURITY.md](SECURITY.md) | Autenticação JWT, armazenamento do token, interceptor com refresh, guards e papéis |
| [DASHBOARDS.md](DASHBOARDS.md) | Os seis dashboards gerenciais, gráficos e exportação CSV/PDF |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Setup local, scripts, ambientes, path aliases, build e CI |
| [DEPLOY.md](DEPLOY.md) | Build de produção e os três alvos de deploy (Vercel, Render, Docker) |
| [TESTS.md](TESTS.md) | Estratégia de testes, estrutura e como rodar/adicionar testes |
| [adr/](adr/) | Architecture Decision Records — o "porquê" das decisões estruturais |

## ADRs

| ADR | Tema |
|---|---|
| [0001](adr/0001-componentes-standalone.md) | Componentes standalone e bootstrap via `appConfig` |
| [0002](adr/0002-roteamento-em-dois-layouts.md) | Roteamento em dois layouts (`LayoutFull` / `LayoutBlank`) |
| [0003](adr/0003-lazy-loading-de-rotas.md) | Lazy loading de todas as rotas com `loadComponent` |
| [0004](adr/0004-autenticacao-jwt-no-client.md) | Autenticação JWT no client com refresh token e fila de requisições |
| [0005](adr/0005-autorizacao-no-front-defense-in-depth.md) | Autorização no front (`roleGuard` + `*appHasRole`) como defense-in-depth |
| [0006](adr/0006-testes-unitarios-com-jest.md) | Testes unitários com Jest no lugar de Karma/Jasmine |
| [0007](adr/0007-testes-e2e-com-playwright.md) | Testes E2E com Playwright e mock de rede |
| [0008](adr/0008-angular-material-com-bootstrap.md) | Angular Material com Bootstrap 5 para utilitários |

## Por onde começar

- **Conhecer o projeto?** Comece pelo [README da raiz](../README.md).
- **Quer rodar localmente?** → [DEVELOPMENT.md](DEVELOPMENT.md).
- **Quer publicar?** → [DEPLOY.md](DEPLOY.md).
- **Quer entender o código?** → [ARCHITECTURE.md](ARCHITECTURE.md).
- **Quer saber o que cada tela faz?** → [FEATURES.md](FEATURES.md) e [DASHBOARDS.md](DASHBOARDS.md).
- **Quer entender login e permissões?** → [SECURITY.md](SECURITY.md).
- **Quer mexer ou adicionar testes?** → [TESTS.md](TESTS.md).
- **Quer entender por que uma decisão foi tomada?** → [adr/](adr/).

## Convenções de manutenção

- Documentação em **português**; termos técnicos em inglês quando consagrados.
- Prefira **tabelas** a prosa para rotas, perfis, scripts e variáveis.
- Use **diagramas Mermaid** — renderizam no GitHub e versionam como código.
- **Linke entre documentos** em vez de duplicar conteúdo.
- Ao tomar uma decisão estrutural, **adicione um ADR** antes de mudar o código; ADRs
  são datados e imutáveis (uma decisão revista vira um ADR novo que substitui o anterior).
