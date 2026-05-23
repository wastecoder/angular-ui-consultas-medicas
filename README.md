# Consultas Médicas — Front-end Angular

Single-page application em **Angular 19** para a gestão de uma clínica: autenticação
por JWT, controle de acesso por perfil, CRUD de médicos, pacientes, consultas e
usuários, e seis dashboards gerenciais. Consome a API Spring Boot do projeto irmão.

A API back-end vive em repositório separado:
[spring-api-consultas-medicas](https://github.com/wastecoder/spring-api-consultas-medicas).

> 📚 **Documentação completa em [`doc/`](doc/)** — comece pelo [índice da documentação](doc/README.md).


## Sobre o projeto

A aplicação atende quatro perfis de usuário — **ADMIN**, **RECEPCIONISTA**, **MEDICO**
e **PACIENTE**. A interface se adapta ao perfil de quem está logado: rotas, itens de
menu e botões aparecem conforme as permissões lidas do JWT.

Principais recursos:

- Autenticação JWT com refresh token automático e opção "lembrar-me".
- CRUD de médicos, pacientes, consultas e usuários, com paginação e filtros server-side.
- Controle de acesso por perfil nas rotas (`roleGuard`) e na interface (`*appHasRole`).
- Seis dashboards gerenciais com gráficos (Chart.js) e exportação em CSV/PDF.
- Tema claro/escuro, barra de progresso global e notificações padronizadas.


## Estrutura da aplicação

```mermaid
flowchart TD
    Browser(["Navegador"]) --> SPA["SPA Angular 19"]
    SPA --> Blank["LayoutBlank — sem navbar"]
    SPA --> Full["LayoutFull — navbar + footer"]
    Blank --> Auth["Login · Cadastro · Recuperar senha"]
    Full --> Guards{"authGuard + roleGuard"}
    Guards --> Feat["Médicos · Pacientes · Consultas · Usuários · Dashboards · Perfil"]
    SPA -.->|"anexa Bearer e renova o token"| API[("API Spring :8080")]
```


## Como rodar

**Pré-requisitos:** Node.js 20+ e npm; o back-end Spring rodando em
`http://localhost:8080` (veja o [README do back](https://github.com/wastecoder/spring-api-consultas-medicas)).

```bash
npm install
npm start
```

A aplicação sobe em `http://localhost:4200`. Para o primeiro acesso, use a conta
padrão criada pelo back-end:

- Usuário: `admin`
- Senha: `123456`

Setup detalhado, scripts e variáveis de ambiente em [doc/DEVELOPMENT.md](doc/DEVELOPMENT.md).


## Telas

| Área | Rota base | Documentação |
|---|---|---|
| Autenticação (login, cadastro, recuperação de senha) | `/login`, `/signup`, `/forgot-password` | [doc/SECURITY.md](doc/SECURITY.md) |
| Médicos, Pacientes, Consultas, Usuários | `/doctors`, `/patients`, `/appointments`, `/users` | [doc/FEATURES.md](doc/FEATURES.md) |
| Dashboards gerenciais (6) | `/dashboards/*` | [doc/DASHBOARDS.md](doc/DASHBOARDS.md) |


## Arquitetura

SPA standalone (sem `AppModule`), orientada a rotas: dois layouts (`LayoutFull` e
`LayoutBlank`), todas as páginas em lazy loading, uma camada de serviços isolando o
HTTP e uma pasta `shared/` de componentes e serviços reutilizáveis. Visão completa —
pastas, fluxos e decisões — em [doc/ARCHITECTURE.md](doc/ARCHITECTURE.md) e nos
[ADRs](doc/adr/).


## Segurança

Autenticação **JWT** stateless: o token é guardado em `localStorage` ou
`sessionStorage` conforme o "lembrar-me", anexado a cada requisição por um interceptor
e renovado de forma transparente via refresh token. O acesso é controlado por perfil
nas rotas e na interface. Detalhes em [doc/SECURITY.md](doc/SECURITY.md).


## Tecnologias

| Camada | Bibliotecas |
|---|---|
| Linguagem / framework | TypeScript 5.7 (estrito), Angular 19.2 (standalone) |
| UI | Angular Material (tema azure-blue), Bootstrap 5 (utilitários), Material Icons / Font Awesome |
| Formulários | Reactive Forms, ngx-mask |
| Gráficos | Chart.js + ng2-charts |
| Datas | date-fns + Material date-fns adapter (locale pt-BR) |
| Autenticação | jwt-decode |
| Testes | Jest (unitário), Playwright (E2E) |
| Build / CI | Angular CLI, GitHub Actions |


## Documentação

| Documento | Conteúdo |
|---|---|
| [doc/README.md](doc/README.md) | Índice da documentação e guia de navegação |
| [doc/ARCHITECTURE.md](doc/ARCHITECTURE.md) | Estrutura, layouts, roteamento, serviços e tema |
| [doc/FEATURES.md](doc/FEATURES.md) | Telas por domínio e matriz de permissões |
| [doc/SECURITY.md](doc/SECURITY.md) | Autenticação, interceptor, guards e papéis |
| [doc/DASHBOARDS.md](doc/DASHBOARDS.md) | Os seis dashboards e exportação |
| [doc/DEVELOPMENT.md](doc/DEVELOPMENT.md) | Setup local, scripts, ambientes e CI |
| [doc/DEPLOY.md](doc/DEPLOY.md) | Build de produção e alvos de deploy |
| [doc/TESTS.md](doc/TESTS.md) | Estratégia e execução de testes |
| [doc/adr/](doc/adr/) | Architecture Decision Records |
