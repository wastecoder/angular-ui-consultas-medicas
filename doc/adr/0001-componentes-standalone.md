# ADR-0001 — Componentes standalone e bootstrap via `appConfig`

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** modelo adotado desde o início do projeto.

## Contexto

O Angular 19 oferece dois modelos para organizar a aplicação: o clássico, com
`NgModule`s (`AppModule` e módulos de feature), e o **standalone**, em que cada
componente, diretiva e pipe declara as próprias dependências e a aplicação sobe via
`bootstrapApplication`. Era preciso escolher um modelo e segui-lo de forma
consistente.

## Decisão

A aplicação é **100% standalone** — não há `AppModule`. O `main.ts` sobe a aplicação
com `bootstrapApplication`, recebendo o `appConfig` de `app.config.ts`, onde fica
toda a configuração raiz (router, `HttpClient` + interceptors, ngx-mask, date
adapter) como uma lista de `providers`.

Cada componente é `standalone: true` e importa suas dependências (módulos do
Material, `ReactiveFormsModule`, diretivas) diretamente no decorator `@Component`.
Detalhes em [ARCHITECTURE.md](../ARCHITECTURE.md).

## Alternativas consideradas

- **NgModules clássicos.** Modelo tradicional, com `AppModule` e módulos de feature.
  Rejeitado: standalone é o padrão recomendado no Angular 19, exige menos boilerplate
  e deixa as dependências de cada componente explícitas no próprio arquivo.
- **Híbrido (standalone + alguns módulos).** Misturar os dois modelos. Rejeitado:
  inconsistência sem ganho — todo o código novo seria standalone de qualquer forma.

## Consequências

- ✅ Menos boilerplate: sem arquivos de módulo, sem `declarations`/`exports`.
- ✅ Dependências explícitas — dá para ver no `@Component` o que cada tela usa.
- ✅ Combina naturalmente com o lazy loading por `loadComponent`
  ([ADR-0003](0003-lazy-loading-de-rotas.md)).
- ⚠️ Imports repetidos entre componentes parecidos; mitigado agrupando o que é comum
  em componentes de `shared/`.
- ➖ Tutoriais e respostas antigas ainda assumem `NgModule` — exige tradução mental.
