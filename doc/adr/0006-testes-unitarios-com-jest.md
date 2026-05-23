# ADR-0006 — Testes unitários com Jest no lugar de Karma/Jasmine

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** o setup padrão de Karma foi substituído ao introduzir os
  testes unitários.

## Contexto

Um projeto Angular vem, por padrão, com **Karma + Jasmine**, que rodam os testes num
navegador real. Isso é mais lento, depende de um browser instalado e atrita com a
execução em CI. Era preciso uma base de testes unitários rápida e estável.

## Decisão

Usar o **Jest** como runner de testes unitários, através do builder
`@angular-builders/jest`, que se integra ao Angular CLI — `ng test` / `npm test`
continuam sendo os comandos. Os testes rodam em `jsdom`, sem navegador. A
configuração fica em `jest.config.js`, com o `moduleNameMapper` espelhando os path
aliases do `tsconfig.json`. Detalhes em [TESTS.md](../TESTS.md).

## Alternativas consideradas

- **Manter Karma + Jasmine.** Setup padrão do Angular. Rejeitado: mais lento, depende
  de um navegador e é mais frágil em CI.
- **Vitest.** Runner moderno e rápido. Rejeitado por ora: a integração com Angular é
  menos madura que a do `@angular-builders/jest`.

## Consequências

- ✅ Testes mais rápidos, sem abrir navegador; CI mais simples.
- ✅ `ng test` / `npm test` continuam funcionando — o builder se encaixa no CLI.
- ✅ Bom isolamento entre testes e uma API de mocks rica.
- ⚠️ `jsdom` não é um navegador real — comportamento muito ligado a layout/DOM real
  fica para os testes E2E ([ADR-0007](0007-testes-e2e-com-playwright.md)).
- ➖ Os argumentos do Jest passam pelo CLI em kebab-case (`--test-path-pattern`), uma
  pegadinha documentada em [TESTS.md](../TESTS.md).
