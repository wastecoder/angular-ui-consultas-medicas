# ADR-0002 — Roteamento em dois layouts (`LayoutFull` / `LayoutBlank`)

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** padrão adotado desde o início do projeto.

## Contexto

A aplicação tem dois tipos de tela com molduras diferentes: as telas autenticadas
precisam de navbar + footer; as de autenticação (login, cadastro, recuperação de
senha) devem aparecer "limpas", sem nenhuma moldura. Era preciso aplicar a moldura
certa sem repetir navbar e footer em cada componente.

## Decisão

O `app.routes.ts` define **dois nós de rota que casam com `path: ''`**, cada um com
um componente de layout como `component` e as telas como `children`:

- `LayoutFullComponent` — navbar + footer; envolve a Home e as áreas autenticadas.
- `LayoutBlankComponent` — sem moldura; envolve as telas de autenticação e o logout.

O `<router-outlet>` de cada layout renderiza a tela filha. Uma página nova entra como
filha do layout adequado. Detalhes em [ARCHITECTURE.md](../ARCHITECTURE.md).

## Alternativas consideradas

- **Layout único com navbar condicional.** Um só shell que esconde a navbar nas
  rotas de auth (ex.: via flag na `data` da rota). Rejeitado: mistura
  responsabilidades no shell e espalha condicionais; o modelo de dois layouts é
  declarativo.
- **navbar/footer dentro de cada componente.** Cada tela importaria a navbar.
  Rejeitado: repetição e risco de inconsistência visual.

## Consequências

- ✅ A moldura é decidida pela árvore de rotas, de forma declarativa.
- ✅ Adicionar uma tela é só escolher de qual layout ela é filha.
- ✅ As telas de autenticação ficam realmente isoladas de navbar/footer.
- ➖ Dois nós casando com `path: ''` podem confundir à primeira leitura do arquivo de
  rotas.
