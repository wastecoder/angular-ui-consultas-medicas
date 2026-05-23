# Segurança — Front-end Consultas Médicas

Como o front-end autentica o usuário, guarda o token, anexa credenciais às
requisições e controla o acesso por perfil. A referência completa dos endpoints de
autenticação está no [back-end](https://github.com/wastecoder/spring-api-consultas-medicas).

## 1. Visão geral

A autenticação é **JWT stateless**. O `AuthService`
(`services/apis/auth/auth.service.ts`) é a única fonte de verdade: faz login, guarda
os tokens, decodifica o JWT e expõe o usuário atual. O `authInterceptor` anexa o
token a cada requisição e o renova quando expira. Os guards (`authGuard`,
`roleGuard`) protegem as rotas; a diretiva `*appHasRole` ajusta a interface.

> O controle de acesso no front é **defense-in-depth** e usabilidade — o back-end é
> a fronteira de segurança real. Ver
> [ADR-0005](adr/0005-autorizacao-no-front-defense-in-depth.md).

## 2. Login e cadastro

| Ação | Endpoint | Observação |
|---|---|---|
| Login | `POST /auth/login` | Recebe `{ username, senha }`; devolve `LoginResponse` |
| Cadastro | `POST /auth/signup` | Self-service de paciente: cria usuário (PACIENTE) + paciente e já autentica |
| Refresh | `POST /auth/refresh` | Troca o refresh token por um novo par de tokens |
| Logout | `POST /auth/logout` | Revoga o refresh token no back; sempre limpa a sessão local |
| Esqueci a senha | `POST /auth/forgot-password` | Dispara o e-mail de recuperação |
| Redefinir senha | `POST /auth/reset-password` | Aplica a nova senha a partir do token |

O `LoginResponse` traz `accessToken`, `refreshToken`, `expiresIn` e `tokenType`.

## 3. Armazenamento do token

Ao autenticar, o `AuthService` grava o token escolhendo o storage conforme a opção
"lembrar-me":

| "Lembrar-me" | Storage | Persistência |
|---|---|---|
| Marcado | `localStorage` | Sobrevive a fechar o navegador |
| Desmarcado | `sessionStorage` | É descartado ao fechar a aba |

Chaves gravadas: `jwt_token` (access token), `refresh_token` e `user_data` (o
payload decodificado do JWT). A leitura sempre tenta `localStorage` e depois
`sessionStorage`, então a aplicação funciona com qualquer um dos modos. O cadastro
(`signup`) usa `localStorage` por padrão.

`clearSession()` apaga as três chaves dos dois storages e zera o usuário atual.

## 4. Sessão e usuário atual

- `isAccessTokenValid()` — decodifica o JWT e compara o `exp` com o horário atual.
- `isLoggedIn()` — `true` se o access token é válido **ou** se há um refresh token.
- `currentUser$` — um `BehaviorSubject` que emite o usuário a cada login/logout; a
  navbar e a diretiva `*appHasRole` reagem a ele.
- `getRoles()` — lê o claim `scope` do JWT, remove o prefixo `ROLE_` e devolve a
  lista de `Funcao`.

## 5. authInterceptor

O `authInterceptor` (`services/apis/auth/auth.interceptor.ts`) é o único ponto que
mexe em token nas requisições — nenhum serviço trata o header `Authorization`.

**Anexar o token.** Em toda requisição que não seja de autenticação, anexa
`Authorization: Bearer <access token>` quando há sessão. As rotas `/auth/login` e
`/auth/refresh` nunca recebem o header; `/auth/logout` recebe (para o back revogar o
token), mas não dispara refresh.

**Tratar 401 / 403.**

```mermaid
flowchart TD
    Resp["Resposta da requisição"] --> Err{"Erro?"}
    Err -->|"OK"| Done["entrega a resposta"]
    Err -->|"401 e há refresh token"| R{"Já está renovando?"}
    Err -->|"401/403 sem refresh"| Login["redireciona para /login"]
    R -->|"Não"| Refresh["POST /auth/refresh, repete a requisição"]
    R -->|"Sim"| Fila["aguarda o refresh em andamento e repete"]
    Refresh -->|"falhou"| Expira["limpa a sessão, avisa e vai para /login"]
```

- Num 401 com refresh token disponível, o interceptor chama `auth.refresh()` e
  **repete** a requisição original com o token novo.
- Requisições concorrentes não disparam vários refresh: a primeira renova e as
  demais ficam numa **fila** (um `BehaviorSubject` compartilhado), seguindo assim que
  o token novo chega.
- Se o refresh falha, a sessão é limpa, um aviso é exibido e o usuário vai para
  `/login`.

Ver [ADR-0004](adr/0004-autenticacao-jwt-no-client.md).

## 6. Guards de rota

| Guard | Onde é aplicado | O que faz |
|---|---|---|
| `authGuard` | Áreas autenticadas (`/doctors`, `/patients`, …, `/perfil`, `/logout`) | Libera se o access token é válido; se expirou mas há refresh, tenta renovar antes; senão, vai para `/login` |
| `roleGuard([...])` | Telas restritas a perfis | Libera se o usuário tem ao menos uma das funções; senão, exibe aviso e redireciona para a Home (`/`) |

`roleGuard` é uma factory: `roleGuard(['ADMIN', 'RECEPCIONISTA'])` devolve um
`CanActivateFn`. Aplique-o nas rotas restritas, sempre junto do `authGuard`.

## 7. Autorização na interface — `*appHasRole`

A diretiva estrutural `*appHasRole` (`shared/auth/has-role.directive.ts`) mostra ou
esconde um trecho de template conforme o perfil:

```html
<button *appHasRole="['ADMIN']">Excluir</button>
```

Ela reage ao `currentUser$`, então a interface se ajusta sozinha após login/logout.
Use-a para esconder ações que o usuário não pode executar — lembrando que o
`roleGuard` (rota) e o back-end continuam sendo as barreiras efetivas.

## 8. Papéis

`Funcao = 'ADMIN' | 'RECEPCIONISTA' | 'MEDICO' | 'PACIENTE'`
(`shared/auth/role.types.ts`). Os papéis vêm do claim `scope` do JWT. A matriz de
telas por perfil está em [FEATURES.md](FEATURES.md).

## 9. Limitações

O front **não é a autoridade de segurança**. Qualquer pessoa pode ler o JWT do web
storage, e os guards e diretivas só melhoram a experiência — quem decide o que cada
perfil pode fazer é o back-end, que revalida o token e as permissões em cada
endpoint. Guardar o token em `localStorage`/`sessionStorage` (e não em cookie
`httpOnly`) é uma escolha consciente, discutida em
[ADR-0004](adr/0004-autenticacao-jwt-no-client.md).
