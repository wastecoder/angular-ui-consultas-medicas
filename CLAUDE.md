# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` / `ng serve` — dev server at http://localhost:4200 (proxies nothing; expects backend at `http://localhost:8080`).
- `npm run build` / `ng build` — production build into `dist/angular-consultas-medicas/`.
- `npm run watch` — development build in watch mode.
- `npm test` / `ng test` — unit tests com **Jest** (via builder `@angular-builders/jest`; config em `jest.config.js`). Para rodar um único spec, filtre pelo caminho: `npm test -- --test-path-pattern auth.guard` (os argumentos do Jest vão em kebab-case porque passam pelo Angular CLI). Para filtrar por nome de teste: `--test-name-pattern "trecho"`; ou marque com `describe.only`/`it.only`. Modo watch: `npm test -- --watch`.
- `ng generate component <name>` — scaffold new component (prefix is `app`).

This project targets **Angular 19** with **strict** TS / strict templates. UI is built with **Angular Material** (azure-blue theme) plus **Bootstrap 5** utility classes; both are wired in `angular.json`. Forms use `ngx-mask` for input masking.

## Architecture

### Standalone, route-driven app
There is no `AppModule`. The app bootstraps via `appConfig` (`src/app/app.config.ts`), which provides:
- `provideRouter(routes)` — routes from `src/app/app.routes.ts`.
- `provideHttpClient(withInterceptors([authInterceptor]))` — JWT is attached globally; no per-service header logic.
- `provideNgxMask()` — masks available app-wide.
- `provideZoneChangeDetection({ eventCoalescing: true })`.

All components are `standalone: true` and import their own dependencies directly.

### Two-layout routing pattern
`app.routes.ts` defines two parent routes that both match `path: ''`, each rendering a different layout shell:
- `LayoutFullComponent` (navbar + footer) wraps Home and the `/doctors/*` tree.
- `LayoutBlankComponent` (no chrome) wraps `/login` and `/logout`.

Each route carries a `data: { title }` used by the navbar/page title. The wildcard route redirects to `/login`. Add new authed pages as children of `LayoutFullComponent`; add public/auth pages as children of `LayoutBlankComponent`.

### Auth flow
- `AuthService` (`src/app/services/apis/auth/auth.service.ts`) is the single source of truth. It posts to `${apiUrl}auth/login`, decodes the JWT with `jwt-decode`, and stores both the token and decoded user under `localStorage` (when "remember me") or `sessionStorage` (otherwise) — keys `jwt_token` and `user_data`. `isLoggedIn()` checks `exp` and self-clears expired tokens. A `BehaviorSubject` (`currentUser$`) lets components react to login state.
- `authInterceptor` attaches `Authorization: Bearer …` to every request when logged in. When not logged in, it lets requests through but redirects to `/login` on any 401/403 response. Don't add token-handling logic in individual services.
- `authGuard` (functional `CanActivateFn`) protects routes — currently used on `/logout`. Apply it via `canActivate: [authGuard]` on any route that needs an active session.

### Domain feature: `doctors`
This is the only feature module today and the template for future ones. Structure under `src/app/pages/doctors/`:
- `doctor.models.ts` — `CreateDoctor`, `EditDoctor`, `DoctorTable`, `DoctorProfile`, `DoctorFilter`, and the Spring-shaped `PageResponse<T>` (`content`, `totalElements`, `totalPages`, `size`, `number`).
- `doctor.constants.ts` — `SIGLAS_CRM` (Brazilian state codes) and `ESPECIALIDADES` enums used by forms and filters.
- `components/doctor-form` and `components/doctor-table` — reusable building blocks shared by `doctor-create`, `doctor-edit`, and `doctor-list` pages.
- `doctor-filter/` — filter UI (home + dialog) that produces a `DoctorFilter` consumed by `DoctorService.listarComFiltros`.
- `doctor-profile/` — read-only profile view.

`DoctorService` (`src/app/services/apis/doctor/doctor.service.ts`) hits `${apiUrl}medicos`. Pagination params are `pagina` / `tamanho` (Portuguese), and filter priority on the backend is: `nome` → `crmSigla + crmDigitos` → `ativo`. The service replicates this priority when building `HttpParams`. Activation/deactivation is via `PATCH /medicos/ativar/{id}` and `/inativar/{id}`.

Regra de negócio: `DELETE /medicos/{id}` é rejeitado pelo back quando o médico está ativo. Por isso, o botão "Excluir" no `DoctorProfileComponent` só aparece se `doctor.ativo === false` (`doctor-profile.component.html`).

Tipos de paginação e ordenação (`PageResponse<T>`, `SortDirection`, `Sort<TField>`) vivem em `src/app/shared/models/pagination.model.ts` (alias `@shared/models/pagination.model`). Cada módulo declara seu próprio literal de campos (ex.: `DoctorSortField`) e aliasa o genérico: `DoctorSort = Sort<DoctorSortField>`. Replicar esse padrão em Pacientes/Consultas/Usuários.

### Path aliases
`tsconfig.json` defines aliases — use them instead of relative `../../..` imports:
- `@pages/*` → `src/app/pages/*`
- `@shared/*` → `src/app/shared/*`
- `@services/*` → `src/app/services/*`
- `@guards/*` → `src/app/guards/*`
- `@env/*` → `src/environments/*`

### Shared services
- `SnackbarService` (`src/app/shared/services/snackbar.service.ts`) — wrapper around `MatSnackBar` with `'success' | 'warning' | 'error'` styling via `snackbar-{type}` panel classes (defined in `src/styles.css`). Use this for all user-facing notifications instead of calling `MatSnackBar` directly.
- `FormattingService` — input/value formatting helpers.
- Confirmation dialogs use the shared `YesNoDialogComponent` in `src/app/shared/components/yes-no-dialog/`.

### Backend contract
The frontend talks to a Spring Boot API at `environment.apiUrl` (default `http://localhost:8080/`). Backend field names are Portuguese (`nome`, `crmSigla`, `crmDigitos`, `especialidade`, `ativo`, `pagina`, `tamanho`) and models mirror them — keep the Portuguese naming when adding new endpoints/DTOs to stay consistent.

### Conventions
- Commit messages follow Conventional Commits in Portuguese (`feat(...)`, `fix(...)`, `refactor(...)`, `docs(...)` with subject in pt-BR).
  - Padrão: `tipo(escopo): assunto em pt-BR no imperativo, minúsculo, sem ponto final`.
  - Tipos usados: `feat`, `fix`, `refactor`, `docs`. O escopo é o nome da feature/área (ex.: `doctor-list`, `doctor-filter`, `navbar`, `shared`, `doctor-profile`, `readme`).
  - Exemplos reais:
    - `refactor(doctor-list): unifica paginação usando PageResponse`
    - `fix(doctor): adiciona tratamento de erro com snackbar e redirecionamento`
    - `feat(navbar): adiciona filtros de médicos e coloca a sub opção de cadastrar como primeira em todas opções`
    - `docs(readme): documenta dominio, dependencia do back-end e setup local`
  - **Nunca adicionar coautoria** (`Co-Authored-By:`), nem do Claude nem de ninguém. Mensagem apenas com a linha de assunto (sem corpo, a menos que seja pedido).
- UI text and code comments are in Portuguese; identifier names are mixed (Portuguese for domain, English for framework/infra).
- Strict template checks are on — null-checks and typed reactive forms are required; avoid `any` in templates.

### Arquivos que nunca devem ser commitados
- `CLAUDE.md` e `progresso-front.md` são arquivos internos de leitura nossa — **não commitar nem fazer push** para o GitHub em hipótese alguma.
- Ao montar `git add`, listar arquivos explicitamente (evitar `git add -A`/`git add .`) ou garantir que esses dois fiquem fora do stage.
