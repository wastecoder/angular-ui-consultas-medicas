# ADR-0008 — Angular Material com Bootstrap 5 para utilitários

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** adotado desde o início da camada visual.

## Contexto

A aplicação precisa de componentes de UI ricos (tabelas, formulários, diálogos,
menus, datepicker) e também de utilitários de layout (grid, flex, espaçamento,
responsividade). Construir tudo do zero seria caro e inconsistente.

## Decisão

Combinar duas bibliotecas com papéis bem distintos:

- **Angular Material** (tema azure-blue) — os **componentes**: tabelas, campos de
  formulário, diálogos, menus, snackbar, paginator e datepicker (com adapter
  `date-fns` em pt-BR).
- **Bootstrap 5** — apenas as **classes utilitárias** (grid, flex, spacing, display
  responsivo). Os componentes JavaScript do Bootstrap **não** são usados.

Ambos entram pelos `styles` do `angular.json`. O JS do Bootstrap não vai para o
bundle. Ver [ARCHITECTURE.md](../ARCHITECTURE.md).

## Alternativas consideradas

- **Só Angular Material.** O Material tem o CDK Layout, mas trabalhar layout
  responsivo só com ele é mais verboso que as classes utilitárias do Bootstrap.
- **Só Bootstrap.** Cobriria layout e componentes, mas os componentes do Bootstrap
  não são nativos do Angular nem tão completos quanto os do Material.
- **CSS utilitário próprio ou Tailwind.** Rejeitado: reinventar (próprio) ou
  adicionar mais uma dependência de build (Tailwind) sem ganho frente ao Bootstrap,
  já conhecido.

## Consequências

- ✅ Componentes ricos do Material somados aos utilitários de layout ágeis do
  Bootstrap.
- ✅ Sem o JS do Bootstrap, o custo extra no bundle é apenas de CSS.
- ⚠️ Dois sistemas de estilo no projeto; exige disciplina (Material = componente,
  Bootstrap = utilitário de layout).
- ➖ A eventual sobreposição de estilos entre as bibliotecas exige atenção pontual de
  CSS.
