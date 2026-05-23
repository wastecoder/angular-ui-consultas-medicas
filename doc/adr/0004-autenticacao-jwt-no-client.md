# ADR-0004 — Autenticação JWT no client com refresh token e fila de requisições

- **Status:** Aceito — 2026-05-21
- **Contexto da decisão:** evoluiu junto com o suporte a refresh token no back-end.

## Contexto

O back-end é stateless e autentica por JWT, com um access token de vida curta e um
refresh token de vida longa. O front precisava: guardar os tokens, anexá-los às
requisições, renovar o access quando expira sem jogar o usuário para fora, e fazer
isso sem que várias requisições simultâneas disparem vários refresh ao mesmo tempo.

## Decisão

- O `AuthService` guarda `jwt_token`, `refresh_token` e `user_data` em `localStorage`
  (quando "lembrar-me") ou `sessionStorage`. A leitura tenta os dois storages.
- O `authInterceptor` anexa `Authorization: Bearer` a toda requisição que não seja de
  autenticação.
- Num **401** com refresh token disponível, o interceptor chama `/auth/refresh` e
  **repete** a requisição original com o token novo.
- Para requisições concorrentes, um flag `isRefreshing` e um `BehaviorSubject`
  compartilhado garantem um **único refresh**: as demais requisições ficam numa fila
  e seguem assim que o token novo chega.
- Se o refresh falha, a sessão é limpa e o usuário vai para `/login`.

Detalhes em [SECURITY.md](../SECURITY.md).

## Alternativas consideradas

- **Cookie `httpOnly` em vez de web storage.** Mais resistente a XSS. Rejeitado por
  ora: exigiria o back setar cookies e tratamento de CSRF; o contrato atual devolve
  os tokens no corpo da resposta.
- **Sem refresh token (só access token).** Mais simples. Rejeitado: a expiração
  curta jogaria o usuário para fora com frequência.
- **Refresh sem fila.** Deixar cada 401 disparar o próprio refresh. Rejeitado: várias
  requisições simultâneas causariam refresh concorrentes e corrida de tokens.

## Consequências

- ✅ Sessão renovada de forma transparente — o usuário não percebe a expiração do
  access token.
- ✅ Um único refresh atende todas as requisições concorrentes.
- ✅ Token-handling centralizado no interceptor — nenhum serviço mexe em header.
- ⚠️ Token em web storage é legível por JavaScript, logo exposto a XSS. Aceito como
  trade-off consciente; o back-end continua sendo a autoridade de segurança.
- ➖ A lógica de fila do interceptor é a parte mais sutil do código de autenticação e
  exige cuidado ao ser alterada.
