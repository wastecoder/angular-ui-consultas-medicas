# ADR-0007 — Testes E2E com Playwright e mock de rede

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** adotado ao criar a suíte de testes E2E.

## Contexto

Os testes unitários ([ADR-0006](0006-testes-unitarios-com-jest.md)) cobrem lógica
isolada, mas não os fluxos do usuário ponta a ponta (login, navegação, RBAC, CRUD na
tela). Esses fluxos precisam de um navegador real — e não deveriam depender de um
back-end Spring no ar, que tornaria o CI lento e instável.

## Decisão

Usar o **Playwright** para os testes E2E, na pasta `e2e/` (separada do `src/`, que é
do Jest). A configuração sobe a aplicação sozinha (`webServer` roda `npm start`). As
respostas do back-end são **mockadas** por teste com `page.route`; os helpers em
`e2e/support/` fazem o baseline de mocks e semeiam um JWT no `localStorage`. Assim a
suíte roda sem o Spring. No CI, o relatório HTML é publicado como artefato. Detalhes
em [TESTS.md](../TESTS.md).

## Alternativas consideradas

- **Cypress.** Ferramenta E2E popular. Rejeitado: o Playwright tem execução paralela
  nativa, suporte multi-browser de fábrica e uma API conveniente de interceptação de
  rede.
- **E2E contra o back-end real.** Mais fiel à integração. Rejeitado para o CI: lento,
  exige subir Spring + banco e fica sensível ao estado dos dados; o mock garante
  testes determinísticos.
- **Não ter testes E2E.** Rejeitado: deixaria os fluxos de tela sem rede de
  segurança.

## Consequências

- ✅ Fluxos de usuário cobertos num navegador real e de forma determinística.
- ✅ A suíte roda sem o back-end — CI rápido e estável.
- ✅ Execução paralela e relatório HTML navegável.
- ⚠️ Os mocks podem divergir do contrato real do back e precisam ser revistos quando
  a API muda.
- ➖ Dois runners e duas pastas de teste (`src/` para Jest, `e2e/` para Playwright) —
  é preciso saber qual usar em cada caso.
