# Testes — Front-end Consultas Médicas

Estratégia de testes do front-end e como executá-los. Os comandos resumidos também
estão em [DEVELOPMENT.md](DEVELOPMENT.md).

## 1. Estratégia

Dois níveis de teste, com ferramentas distintas:

```mermaid
flowchart TD
    UNIT["Unitário · Jest — 128 testes em 11 arquivos<br/>serviços HTTP, guards, interceptor, diretivas"]
    E2E["E2E · Playwright — 26 testes em 7 arquivos<br/>fluxos completos no navegador"]
    UNIT --> E2E
```

- **Unitário (Jest)** — base larga: testa lógica isolada (serviços, guards,
  interceptor, diretivas) com o `HttpClient` mockado. Rápido, roda em jsdom.
- **E2E (Playwright)** — topo: sobe a aplicação real no navegador e simula o usuário,
  com as respostas do back **mockadas** (não precisa do Spring no ar).

## 2. Testes unitários — Jest

O projeto usa **Jest** (não Karma/Jasmine — ver
[ADR-0006](adr/0006-testes-unitarios-com-jest.md)), através do builder
`@angular-builders/jest`. A configuração fica em `jest.config.js`: os testes são
buscados só em `src/`, e o `moduleNameMapper` espelha os path aliases do
`tsconfig.json`.

### Como rodar

| Comando | O que faz |
|---|---|
| `npm test` | Roda toda a suíte unitária |
| `npm test -- --watch` | Modo watch (re-roda ao salvar) |
| `npm test -- --coverage` | Gera o relatório de cobertura |
| `npm test -- --ci` | Modo CI (usado no pipeline) |
| `npm test -- --test-path-pattern auth.guard` | Roda só os specs cujo caminho casa |
| `npm test -- --test-name-pattern "expira"` | Roda só os testes cujo nome casa |

> Os argumentos do Jest vão em **kebab-case** (`--test-path-pattern`) porque passam
> pelo Angular CLI antes de chegar ao Jest.

### O que está coberto

Atualmente 128 testes em 11 arquivos `*.spec.ts`:

| Área | Arquivo(s) |
|---|---|
| Autenticação (login, refresh, storage, papéis) | `services/apis/auth/auth.service.spec.ts` |
| Interceptor de token (anexar, 401, fila de refresh) | `services/apis/auth/auth.interceptor.spec.ts` |
| Serviços de domínio | `services/apis/{doctor,patient,appointment,user}/*.service.spec.ts` |
| Guards de rota | `guards/auth.guard.spec.ts`, `guards/role.guard.spec.ts` |
| Autorização na UI | `shared/auth/has-role.directive.spec.ts`, `shared/auth/role.types.spec.ts` |
| Formatação | `shared/services/formatting.service.spec.ts` |

## 3. Testes E2E — Playwright

Os testes E2E ficam na pasta `e2e/` e usam **Playwright** (não Cypress — ver
[ADR-0007](adr/0007-testes-e2e-com-playwright.md)). A config (`playwright.config.ts`)
sobe a aplicação sozinha (`webServer` roda `npm start`), aponta a `baseURL` para
`http://localhost:4200`, executa no Chromium e gera um relatório HTML em
`playwright-report/`.

### Mock de rede

Os testes **não dependem do back-end real**. Cada teste intercepta as chamadas HTTP
com `page.route` e devolve respostas controladas. Os helpers em `e2e/support/`:

- `auth.ts` — `autenticar(page, funcao)` semeia o `localStorage` com um JWT válido
  (via `addInitScript`); `respostaLogin()` monta um `LoginResponse`.
- `mocks.ts` — `mockApiBaseline(page)` responde 200 vazio a qualquer chamada não
  mockada (evita que um back real responda 401 no meio do teste); `pagina()` monta um
  `PageResponse`.

### Como rodar

| Comando | O que faz |
|---|---|
| `npm run e2e` | Roda toda a suíte E2E (headless) |
| `npm run e2e:ui` | Abre o modo interativo (UI mode) |
| `npx playwright test --headed` | Roda mostrando o navegador |
| `npx playwright test e2e/login.spec.ts` | Roda um arquivo específico |
| `npx playwright show-report` | Abre o último relatório HTML |

> Na primeira execução, instale o navegador: `npx playwright install chromium`.

### O que está coberto

Atualmente 26 testes em 7 arquivos `*.spec.ts`:

| Fluxo | Arquivo |
|---|---|
| Login (credenciais válidas e inválidas) | `e2e/login.spec.ts` |
| Controle de acesso (rota protegida, RBAC) | `e2e/access-control.spec.ts` |
| Médicos (CRUD, ativar/inativar/excluir, filtros) | `e2e/doctors.spec.ts` |
| Pacientes (CRUD) | `e2e/patients.spec.ts` |
| Consultas (agendamento) | `e2e/appointments.spec.ts` |
| Logout (com confirmação) | `e2e/logout.spec.ts` |
| Recuperação de senha | `e2e/password-recovery.spec.ts` |

## 4. Como adicionar um teste

- **Unitário** — crie um `*.spec.ts` ao lado do código testado, dentro de `src/`. O
  Jest o descobre automaticamente. Mocke o HTTP com `HttpTestingController`.
- **E2E** — crie um `*.spec.ts` em `e2e/`. Reaproveite os helpers de `e2e/support/`:
  comece por `mockApiBaseline(page)`, registre os mocks específicos depois (o
  Playwright dá precedência à última rota registrada) e use `autenticar()` para já
  começar logado.
