# Arquitetura — Front-end Consultas Médicas

Este documento descreve a estrutura do código, o modelo de roteamento e os padrões
transversais do front-end. Para o passo a passo de execução, veja
[DEVELOPMENT.md](DEVELOPMENT.md); para autenticação e permissões, [SECURITY.md](SECURITY.md).

## 1. Visão geral

Single-page application em Angular 19, **standalone** (sem `AppModule`) e **orientada
a rotas**. Não há estado global compartilhado além da sessão de autenticação: cada
página busca seus próprios dados por uma camada de serviços HTTP. O TypeScript roda
em modo estrito, com `strictTemplates` ligado.

| Aspecto | Escolha |
|---|---|
| Framework | Angular 19.2 |
| Componentes | Standalone, sem NgModule — ver [ADR-0001](adr/0001-componentes-standalone.md) |
| Roteamento | Dois layouts + lazy loading — ver [ADR-0002](adr/0002-roteamento-em-dois-layouts.md), [ADR-0003](adr/0003-lazy-loading-de-rotas.md) |
| Estado | Local ao componente; `signal`/`computed` do Angular |
| HTTP | `HttpClient` + interceptors funcionais |
| UI | Angular Material + Bootstrap 5 — ver [ADR-0008](adr/0008-angular-material-com-bootstrap.md) |
| Detecção de mudança | Zone.js com `eventCoalescing` |

## 2. Estrutura de pastas

```
src/
├── app/
│   ├── app.config.ts          # providers raiz (router, http, máscaras, datas)
│   ├── app.routes.ts          # árvore de rotas (dois layouts + lazy loading)
│   ├── layouts/               # LayoutFullComponent, LayoutBlankComponent
│   ├── pages/                 # uma pasta por feature/domínio
│   │   ├── auth/              # login, signup, forgot/reset password
│   │   ├── home/  logout/  profile/
│   │   ├── doctors/  patients/  appointments/  users/
│   │   └── dashboards/        # 6 dashboards gerenciais
│   ├── services/
│   │   ├── apis/              # um serviço HTTP por recurso do back
│   │   └── interceptors/      # loadingInterceptor
│   ├── guards/                # authGuard, roleGuard
│   └── shared/                # reutilizáveis entre features
│       ├── auth/              # tipo Funcao, diretiva *appHasRole
│       ├── components/        # navbar, footer, toast-snackbar, yes-no-dialog
│       ├── directives/        # máscaras e helpers de template
│       ├── models/            # PageResponse<T>, Sort<T>, FormatoExportacao
│       └── services/          # snackbar, theme, loading, formatting, ...
├── environments/              # environment.ts / environment.prod.ts
├── index.html                 # shell HTML + script anti-flash de tema
└── styles.css                 # tokens de cor (claro/escuro) e estilos globais
```

Cada feature em `pages/` segue o mesmo desenho: as páginas (`*-list`, `*-create`,
`*-edit`, `*-profile`, `*-filter`), uma pasta `components/` com blocos reutilizáveis
(`*-form`, `*-table`), um `*.models.ts` com os tipos e um `*.constants.ts` com enums.

## 3. Bootstrap e configuração

Não há `AppModule`. A aplicação sobe em `main.ts` via `bootstrapApplication`, e toda
a configuração raiz está em `app.config.ts`:

- `provideRouter(routes)` — rotas de `app.routes.ts`.
- `provideHttpClient(withInterceptors([authInterceptor, loadingInterceptor]))` — o
  JWT é anexado globalmente; nenhum serviço trata header de token.
- `provideNgxMask()` — máscaras de input disponíveis em toda a aplicação.
- `provideDateFnsAdapter()` + `{ provide: MAT_DATE_LOCALE, useValue: ptBR }` — datas
  do Material com `date-fns` e locale pt-BR.
- `provideZoneChangeDetection({ eventCoalescing: true })`.

Por serem standalone, os componentes importam suas próprias dependências (módulos do
Material, `ReactiveFormsModule`, diretivas) diretamente no decorator `@Component`.
Ver [ADR-0001](adr/0001-componentes-standalone.md).

## 4. Roteamento em dois layouts

`app.routes.ts` define **dois nós de rota que casam com `path: ''`**, cada um
renderizando um shell diferente:

```mermaid
flowchart TD
    Root["app.routes.ts"]
    Root --> LF["LayoutFullComponent — navbar + footer"]
    Root --> LB["LayoutBlankComponent — sem navbar"]
    Root --> WC["rota coringa → /login"]
    LF --> Home["'' — Home (pública)"]
    LF --> Authed["doctors · patients · appointments · users · dashboards · perfil"]
    Authed --> G["authGuard (+ roleGuard nas telas restritas)"]
    LB --> Pub["login · signup · forgot-password · reset-password"]
    LB --> LO["logout — authGuard"]
```

- `LayoutFullComponent` — navbar + footer; envolve a Home e as áreas autenticadas.
- `LayoutBlankComponent` — sem chrome; envolve as telas de autenticação e o logout.

Cada rota carrega um `data: { title }` usado pela navbar/título da página. A rota
coringa (`path: '**'`) redireciona para `/login`.

Para adicionar uma página autenticada, inclua-a como filha de `LayoutFullComponent`
com `canActivate: [authGuard]` (e `roleGuard([...])` se for restrita a perfis); para
páginas públicas ou de autenticação, como filha de `LayoutBlankComponent`. O catálogo
completo de rotas e os perfis de cada uma estão em [FEATURES.md](FEATURES.md).

## 5. Lazy loading

Todas as páginas usam `loadComponent` com `import()` dinâmico — cada rota vira um
chunk separado, baixado sob demanda. O bundle inicial (`main`) carrega apenas o
shell, os layouts e o core do Angular/Material; o código pesado dos dashboards
(Chart.js) só é baixado quando o usuário abre um dashboard. Ver
[ADR-0003](adr/0003-lazy-loading-de-rotas.md).

## 6. Camada de serviços

`services/apis/` tem **um serviço HTTP por recurso do back-end**: `AuthService`,
`DoctorService`, `PatientService`, `AppointmentService`, `UserService` e seis
serviços de relatório (`relatorio-consulta`, `relatorio-financeiro`,
`relatorio-medico`, `relatorio-operacional`, `relatorio-paciente`,
`relatorio-produtividade`). Os serviços:

- são `providedIn: 'root'` (singletons);
- montam a URL a partir de `environment.apiUrl`;
- recebem e retornam os tipos do `*.models.ts` da feature;
- **não** tratam autenticação — o `authInterceptor` cuida do header `Authorization`.

Exemplo — `DoctorService` (`services/apis/doctor/doctor.service.ts`) consome
`${apiUrl}medicos`: `listar`/`listarComFiltros` (GET paginado), `buscarPorId`,
`meuPerfil`, `cadastrar` (POST), `atualizar` (PUT), `excluir` (DELETE) e
`ativar`/`inativar` (PATCH).

## 7. Paginação e ordenação

Os tipos genéricos vivem em `shared/models/pagination.model.ts`:

- `PageResponse<T>` — espelha o `Page<T>` do Spring (`content`, `totalElements`,
  `totalPages`, `size`, `number`).
- `Sort<TField>` — `{ ordenarPor, direcao }`, com `SortDirection = 'asc' | 'desc'`.

Cada feature declara o seu literal de campos e aliasa o genérico — ex.:
`DoctorSort = Sort<DoctorSortField>`. Os parâmetros enviados ao back são em
português: `pagina`, `tamanho`, `ordenarPor`, `direcao`.

## 8. Pasta `shared/`

Reúne o que é usado por mais de uma feature:

- `shared/auth/` — o tipo `Funcao` (perfil de usuário) e a diretiva estrutural
  `*appHasRole`, que mostra/esconde trechos de template conforme o perfil.
- `shared/components/` — `navbar`, `footer`, `toast-snackbar` e `yes-no-dialog`
  (diálogo genérico de confirmação para ações destrutivas).
- `shared/models/` — `PageResponse<T>`, `Sort<T>` e `FormatoExportacao`.
- `shared/services/`:

| Serviço | Responsabilidade |
|---|---|
| `SnackbarService` | Notificações `success`/`warning`/`error` via `ToastSnackbarComponent` |
| `ThemeService` | Tema claro/escuro e cores derivadas para os gráficos |
| `LoadingService` | Conta as requisições HTTP em voo; alimenta a barra de progresso global |
| `FormattingService` | Helpers de formatação de valores |
| `FileDownloadService` | Dispara o download de um `Blob` no navegador |
| `RelatorioExportService` | Monta a chamada de exportação CSV/PDF dos relatórios |

Notificações sempre passam pelo `SnackbarService` — nunca `MatSnackBar` direto. Toda
ação destrutiva é confirmada com o `YesNoDialogComponent`.

## 9. Estilização e tema

A UI combina **Angular Material** (tema azure-blue, componentes) com **Bootstrap 5**
(apenas classes utilitárias de grid/spacing) — ver
[ADR-0008](adr/0008-angular-material-com-bootstrap.md).

O tema claro/escuro é controlado por **tokens CSS** em `styles.css`: o `:root` traz
os valores do tema escuro (padrão) e `:root[data-theme="light"]` os sobrescreve para
o claro. O `ThemeService` apenas liga/desliga o atributo `data-theme` no `<html>` e
persiste a escolha em `localStorage` (chave `theme`). Um script inline no
`index.html` aplica o tema salvo **antes** de o Angular subir, evitando o "flash" do
tema errado. Como o Chart.js não lê variáveis CSS, o `ThemeService` expõe um
`chartColors` computado que os dashboards usam para redesenhar os gráficos ao trocar
de tema.

## 10. Interceptors HTTP

Dois interceptors funcionais, registrados em `app.config.ts`:

- `authInterceptor` (`services/apis/auth/auth.interceptor.ts`) — anexa
  `Authorization: Bearer`, trata 401/403 e renova o token. Detalhado em
  [SECURITY.md](SECURITY.md).
- `loadingInterceptor` (`services/interceptors/loading.interceptor.ts`) —
  incrementa/decrementa o contador do `LoadingService` a cada requisição,
  alimentando a barra de progresso global.

## 11. Contrato com o back-end

O front consome a API Spring Boot em `environment.apiUrl` (padrão
`http://localhost:8080/`). Os nomes de campo seguem o back, em **português** (`nome`,
`crmSigla`, `crmDigitos`, `especialidade`, `ativo`, `pagina`, `tamanho`) — os models
do front espelham essa nomenclatura. A referência dos endpoints está na documentação
do [repositório do back-end](https://github.com/wastecoder/spring-api-consultas-medicas).

## 12. Path aliases

`tsconfig.json` define aliases — use-os em vez de `../../..`:

| Alias | Caminho |
|---|---|
| `@pages/*` | `src/app/pages/*` |
| `@shared/*` | `src/app/shared/*` |
| `@services/*` | `src/app/services/*` |
| `@guards/*` | `src/app/guards/*` |
| `@env/*` | `src/environments/*` |

Os mesmos aliases estão espelhados no `jest.config.js` (`moduleNameMapper`) para os
testes resolverem os imports.

## 13. Decisões registradas

As decisões estruturais do front estão nos [ADRs](adr/). Veja em especial
[ADR-0001](adr/0001-componentes-standalone.md) (standalone),
[ADR-0002](adr/0002-roteamento-em-dois-layouts.md) (dois layouts),
[ADR-0003](adr/0003-lazy-loading-de-rotas.md) (lazy loading) e
[ADR-0008](adr/0008-angular-material-com-bootstrap.md) (Material + Bootstrap).
