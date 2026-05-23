# Desenvolvimento — Front-end Consultas Médicas

Como preparar o ambiente, rodar a aplicação e o que cada script faz. Para publicar,
veja [DEPLOY.md](DEPLOY.md); para testes, [TESTS.md](TESTS.md).

## 1. Pré-requisitos

- **Node.js 20+** e **npm** (a CI usa Node 22).
- O **back-end Spring** rodando em `http://localhost:8080` — sem ele, login e
  listagens falham. Suba a API pelo
  [repositório do back-end](https://github.com/wastecoder/spring-api-consultas-medicas).

## 2. Setup inicial

```bash
npm install
```

## 3. Rodar em desenvolvimento

```bash
npm start
```

Sobe o dev server em `http://localhost:4200` com recarga automática. Login padrão:
`admin` / `123456` (conta criada pelo back-end).

## 4. Scripts

| Comando | O que faz |
|---|---|
| `npm start` | Dev server em `http://localhost:4200` |
| `npm run build` | Build de produção em `dist/angular-consultas-medicas/browser/` |
| `npm run watch` | Build de desenvolvimento em watch mode |
| `npm test` | Testes unitários com Jest |
| `npm run e2e` | Testes E2E com Playwright (headless) |
| `npm run e2e:ui` | Testes E2E no modo interativo (UI) |

Filtros, watch mode e cobertura dos testes estão em [TESTS.md](TESTS.md).

## 5. Comandos do Angular CLI

O CLI roda via `npm run ng -- <args>` ou pelo `ng` global. O prefixo de componentes
é `app`:

```bash
ng generate component pages/minha-feature/minha-tela
```

## 6. Ambientes

A URL da API vem de `src/environments/`:

| Arquivo | Uso | `apiUrl` padrão |
|---|---|---|
| `environment.ts` | Desenvolvimento (`npm start`) | `http://localhost:8080/` |
| `environment.prod.ts` | Build de produção | `https://api.SEU-DOMINIO.com/` (ajuste antes de publicar) |

No build de produção, o `angular.json` troca `environment.ts` por
`environment.prod.ts` via `fileReplacements`. Edite o `apiHost` em
`environment.prod.ts` antes de gerar o build — ver [DEPLOY.md](DEPLOY.md). Ambos os
arquivos definem `tokenKey: 'jwt_token'`.

## 7. Path aliases

Importe pelos aliases do `tsconfig.json`, não por `../../..`:

| Alias | Caminho |
|---|---|
| `@pages/*` | `src/app/pages/*` |
| `@shared/*` | `src/app/shared/*` |
| `@services/*` | `src/app/services/*` |
| `@guards/*` | `src/app/guards/*` |
| `@env/*` | `src/environments/*` |

Os mesmos aliases estão no `jest.config.js` para os testes resolverem os imports.

## 8. Build

`npm run build` usa o builder `application` do Angular e gera os estáticos em
`dist/angular-consultas-medicas/browser/`. A configuração de produção
(`angular.json`) liga o `outputHashing` (cache-busting) e impõe budgets de tamanho:

| Budget | Aviso | Erro |
|---|---|---|
| Bundle inicial | 1 MB | 1,25 MB |
| CSS por componente | 4 kB | 8 kB |

## 9. Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada push e pull request na branch
`main`, em dois jobs paralelos (Ubuntu, Node 22):

- **build-and-test** — `npm ci`, `npm run build` e `npm test -- --ci`.
- **e2e** — `npm ci`, instala o Chromium do Playwright e roda `npm run e2e`; publica
  o `playwright-report/` como artefato (retido por 7 dias).

## 10. Troubleshooting

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Login falha, listas vazias ou redireciona para `/login` | Back-end fora do ar em `http://localhost:8080` | Suba a API; confira `apiUrl` em `environment.ts` |
| Erro de CORS no console | Back não libera a origem do front | Habilite CORS no Spring para `http://localhost:4200` |
| Acesso direto a uma rota dá 404 (em produção) | Host sem fallback de SPA | Configure o rewrite para `index.html` — ver [DEPLOY.md](DEPLOY.md) |
| `npm run e2e` não encontra navegador | Browsers do Playwright não instalados | `npx playwright install chromium` |
| Build estoura o budget | Bundle inicial grande demais | Garanta o lazy loading da nova rota (`loadComponent`) |
