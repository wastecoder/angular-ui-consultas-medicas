# Telas e funcionalidades — Front-end Consultas Médicas

Catálogo das telas da aplicação, organizadas por domínio, com as rotas, o que cada
tela faz e os perfis que podem acessá-la. O modelo de roteamento está em
[ARCHITECTURE.md](ARCHITECTURE.md); o fluxo de autenticação, em [SECURITY.md](SECURITY.md).

## Convenções

- Toda rota sob o `LayoutFullComponent` exige sessão ativa (`authGuard`); as telas
  restritas a perfis acrescentam um `roleGuard([...])`.
- As páginas de cada domínio seguem o mesmo padrão: **lista**, **cadastro**,
  **edição**, **perfil** (somente leitura) e **filtro**.
- As listas são paginadas e ordenadas no servidor (`PageResponse<T>`, parâmetros
  `pagina`/`tamanho`/`ordenarPor`/`direcao`).
- Os nomes de campo seguem o back-end, em português.

## Telas públicas

Renderizadas no `LayoutBlankComponent`, sem navbar/footer. O fluxo completo de
autenticação está em [SECURITY.md](SECURITY.md).

| Rota | Tela | Função |
|---|---|---|
| `/login` | Login | Autenticação com usuário e senha; opção "lembrar-me" |
| `/signup` | Cadastro | Cadastro self-service de paciente (cria usuário + paciente) |
| `/forgot-password` | Esqueci a senha | Solicita o e-mail de recuperação |
| `/reset-password` | Redefinir senha | Define a nova senha a partir do token recebido |

## Médicos — `/doctors`

CRUD de médicos. Consome o `DoctorService` (`${apiUrl}medicos`). Os formulários usam
as constantes `SIGLAS_CRM` (27 estados) e `ESPECIALIDADES` (10 especialidades) de
`doctor.constants.ts`.

| Rota | Tela | Perfis |
|---|---|---|
| `/doctors` | Lista paginada | ADMIN, RECEPCIONISTA |
| `/doctors/create` | Cadastro | ADMIN, RECEPCIONISTA |
| `/doctors/:id/edit` | Edição | ADMIN |
| `/doctors/:id/profile` | Perfil (somente leitura) | ADMIN, RECEPCIONISTA, MEDICO |
| `/doctors/filter` | Filtro | ADMIN, RECEPCIONISTA |

- A lista permite **ativar / inativar / excluir** o médico, com diálogo de confirmação.
- Filtros disponíveis: `nome`, `crmSigla + crmDigitos`, `especialidade` e `ativo`. A
  prioridade aplicada pelo back é `nome` → `crmSigla (+ crmDigitos)` → `ativo`.
- **Regra de negócio:** o back rejeita `DELETE /medicos/{id}` quando o médico está
  ativo. Por isso o botão "Excluir" no perfil só aparece quando `ativo === false` —
  é preciso inativar o médico antes de excluí-lo.

## Pacientes — `/patients`

CRUD de pacientes, espelhando a estrutura de Médicos. Consome o `PatientService`
(`${apiUrl}pacientes`).

| Rota | Tela | Perfis |
|---|---|---|
| `/patients` | Lista paginada | ADMIN, RECEPCIONISTA |
| `/patients/create` | Cadastro | ADMIN, RECEPCIONISTA |
| `/patients/:id/edit` | Edição | ADMIN |
| `/patients/:id/profile` | Perfil (somente leitura) | ADMIN, RECEPCIONISTA, PACIENTE |
| `/patients/filter` | Filtro | ADMIN, RECEPCIONISTA |

## Consultas — `/appointments`

Agendamento e acompanhamento de consultas. Consome o `AppointmentService`
(`${apiUrl}consultas`). Uma consulta tem status **AGENDADA**, **REALIZADA** ou
**CANCELADA**.

| Rota | Tela | Perfis |
|---|---|---|
| `/appointments` | Lista paginada | ADMIN, RECEPCIONISTA, MEDICO, PACIENTE |
| `/appointments/create` | Agendamento | ADMIN, RECEPCIONISTA, MEDICO, PACIENTE |
| `/appointments/:id/edit` | Edição | ADMIN, RECEPCIONISTA |
| `/appointments/:id/profile` | Perfil (somente leitura) | ADMIN, RECEPCIONISTA |
| `/appointments/filter` | Filtro | ADMIN, RECEPCIONISTA |

O formulário usa o componente `person-autocomplete` para escolher médico e paciente.

## Usuários — `/users`

CRUD das contas de acesso ao sistema. Consome o `UserService` (`${apiUrl}usuarios`).

| Rota | Tela | Perfis |
|---|---|---|
| `/users` | Lista paginada | ADMIN, RECEPCIONISTA |
| `/users/create` | Cadastro | ADMIN, RECEPCIONISTA |
| `/users/:id/edit` | Edição | ADMIN |
| `/users/:id/profile` | Perfil (somente leitura) | ADMIN, RECEPCIONISTA |
| `/users/filter` | Filtro | ADMIN, RECEPCIONISTA |

## Dashboards — `/dashboards/*`

Seis dashboards gerenciais, restritos a ADMIN e RECEPCIONISTA. Documentados em
detalhe em [DASHBOARDS.md](DASHBOARDS.md).

## Demais telas

| Rota | Tela | Acesso |
|---|---|---|
| `/` | Home | Pública (porta de entrada do `LayoutFull`) |
| `/perfil` | Meu perfil | Qualquer usuário autenticado |
| `/logout` | Logout | Qualquer usuário autenticado (com confirmação) |

## Matriz de permissões

Resumo das telas por perfil. `✓` = acesso liberado; as demais combinações são
bloqueadas pelo `roleGuard`, que redireciona com aviso.

| Área | ADMIN | RECEPCIONISTA | MEDICO | PACIENTE |
|---|:---:|:---:|:---:|:---:|
| Médicos — lista / cadastro / filtro | ✓ | ✓ | | |
| Médicos — edição | ✓ | | | |
| Médicos — perfil | ✓ | ✓ | ✓ | |
| Pacientes — lista / cadastro / filtro | ✓ | ✓ | | |
| Pacientes — edição | ✓ | | | |
| Pacientes — perfil | ✓ | ✓ | | ✓ |
| Consultas — lista / agendamento | ✓ | ✓ | ✓ | ✓ |
| Consultas — edição / perfil / filtro | ✓ | ✓ | | |
| Usuários — lista / cadastro / filtro / perfil | ✓ | ✓ | | |
| Usuários — edição | ✓ | | | |
| Dashboards (6) | ✓ | ✓ | | |
| Meu perfil · Logout | ✓ | ✓ | ✓ | ✓ |

> Esta matriz reflete os perfis exigidos pelo `roleGuard` nas rotas. O back-end
> aplica as suas próprias verificações de autorização — o controle no front é de
> usabilidade, não a fronteira de segurança
> ([ADR-0005](adr/0005-autorizacao-no-front-defense-in-depth.md)).
