# ADR-0003 — Lazy loading de todas as rotas com `loadComponent`

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** introduzido na conversão das rotas para lazy loading.

## Contexto

Carregar todo o código da aplicação no bundle inicial deixa a primeira renderização
lenta. Telas pesadas — em especial os dashboards, que trazem o Chart.js — penalizam
até quem nunca abre um dashboard.

## Decisão

Toda página é carregada com `loadComponent` e `import()` dinâmico. Cada rota vira um
**chunk separado**, baixado apenas quando acessada. O bundle inicial (`main`) carrega
só o shell, os dois layouts e o core do Angular/Material.

O `angular.json` mantém budgets de tamanho (1 MB de aviso / 1,25 MB de erro no bundle
inicial) que falham o build se algo grande vazar para o `main`. Ver
[ARCHITECTURE.md](../ARCHITECTURE.md).

## Alternativas consideradas

- **Eager loading (tudo no bundle inicial).** Mais simples, sem `import()`.
  Rejeitado: bundle inicial grande, com o Chart.js incluído mesmo para quem só faz
  login.
- **Lazy loading por feature module (`loadChildren`).** Carregar módulos inteiros.
  Rejeitado: exigiria `NgModule`s, contra o [ADR-0001](0001-componentes-standalone.md);
  com standalone, `loadComponent` é mais granular.

## Consequências

- ✅ Bundle inicial enxuto; primeira renderização mais rápida.
- ✅ O Chart.js só é baixado quando um dashboard é aberto.
- ✅ Os budgets do `angular.json` protegem o bundle inicial contra regressões.
- ⚠️ Há um pequeno atraso na primeira visita a cada rota (download do chunk);
  imperceptível na rede local.
- ➖ Cada rota nova precisa lembrar de usar `loadComponent`.
