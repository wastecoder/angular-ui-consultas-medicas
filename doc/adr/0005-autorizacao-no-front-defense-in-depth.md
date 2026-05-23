# ADR-0005 — Autorização no front (`roleGuard` + `*appHasRole`) como defense-in-depth

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** adotado ao introduzir os perfis de usuário.

## Contexto

A aplicação tem quatro perfis (**ADMIN**, **RECEPCIONISTA**, **MEDICO**,
**PACIENTE**) com permissões diferentes. O back-end já valida a autorização em cada
endpoint, mas, sem nenhum controle no front, um usuário veria botões e rotas que
sempre resultariam em 403 — uma experiência ruim.

## Decisão

Replicar a autorização no front, deixando claro que ela serve à **usabilidade**, não
à segurança:

- `roleGuard([...])` — uma factory que devolve um `CanActivateFn`; bloqueia a rota se
  o usuário não tem nenhum dos perfis exigidos e redireciona para a Home com aviso.
- `*appHasRole` — diretiva estrutural que mostra/esconde trechos de template conforme
  o perfil; reage ao `currentUser$`, atualizando-se sozinha em login/logout.

Os perfis vêm do claim `scope` do JWT. O back-end continua sendo a fronteira de
segurança real — o front apenas evita oferecer ações que vão falhar. Detalhes em
[SECURITY.md](../SECURITY.md).

## Alternativas consideradas

- **Confiar só no back-end.** Não fazer controle no front. Rejeitado: o usuário veria
  ações proibidas e só descobriria o bloqueio ao receber um 403.
- **`*ngIf` manual com checagem de perfil espalhada.** Rejeitado: lógica repetida;
  uma diretiva dedicada centraliza a regra e ainda reage a login/logout.
- **Tratar o front como autoridade de autorização.** Rejeitado: qualquer controle no
  client é burlável — segurança é responsabilidade do back-end.

## Consequências

- ✅ A interface mostra só o que o perfil pode fazer — menos 403 inesperados.
- ✅ Guard e diretiva centralizam a regra; `*appHasRole` se atualiza sozinha.
- ⚠️ A regra de perfis fica em dois lugares (front e back) e precisa ser mantida em
  sincronia.
- ➖ Risco de alguém interpretar o controle do front como suficiente — por isso o
  caráter "defense-in-depth" está documentado aqui e em [SECURITY.md](../SECURITY.md).
