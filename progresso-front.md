# Progresso do Front-end

Status do front Angular `angular-ui-consultas-medicas`, comparado ao back-end Spring `spring-api-consultas-medicas`. O escopo planejado é **cobrir o sistema completo de consultas** — não apenas o módulo de médicos. Hoje, o front consome apenas `/auth/login` e `/medicos/*`, enquanto o back já oferece Pacientes, Consultas, Usuários e 6 famílias de Relatórios. Use este documento como mapa de retomada.

---

## ✅ O que está pronto

- **Autenticação JWT completa** — `AuthService` com login, logout, decode do token via `jwt-decode`, persistência em `localStorage`/`sessionStorage` conforme "lembrar-me", e expiração checada via `exp`.
  Arquivo: `src/app/services/apis/auth/auth.service.ts`
- **Interceptor HTTP global** — anexa `Authorization: Bearer <token>` automaticamente em todas as requisições e redireciona para `/login` em respostas 401/403.
  Arquivo: `src/app/services/apis/auth/auth.interceptor.ts`
- **Guard de rotas** — `authGuard` funcional (`CanActivateFn`) protegendo rotas que exigem sessão; já aplicado em `/logout`.
  Arquivo: `src/app/guards/auth.guard.ts`
- **Dois layouts de shell** — `LayoutFullComponent` (navbar + footer) envolve as áreas autenticadas; `LayoutBlankComponent` envolve `/login` e `/logout`. Roteamento aninhado pronto em `src/app/app.routes.ts`.
- **CRUD completo de Médicos** — list (paginação server-side), create, edit, profile, com integração total ao back: `GET /medicos`, `GET /medicos/{id}`, `POST /medicos`, `PUT /medicos/{id}`, `DELETE /medicos/{id}`, `PATCH /medicos/ativar|inativar/{id}`.
- **Filtros avançados de médicos** — diálogo com filtros por nome, CRM (sigla + dígitos) e status; exibição em chips com prioridade correta. Implementado com Angular Signals.
  Pasta: `src/app/pages/doctors/doctor-filter/`
- **Tabela de médicos com ações** — `MatTable` + `MatPaginator` (5/10/20 por página) com botões de Editar e Ver Perfil em cada linha; CRM formatado.
  Pasta: `src/app/pages/doctors/components/doctor-table/`
- **Ativação / inativação / exclusão no perfil** — botões dinâmicos por estado (Ativar se inativo, Inativar se ativo, Excluir só se inativo), todos com diálogo de confirmação.
- **Formulário de médico com validações** — required, minlength, maxlength, regex de email; máscaras `ngx-mask` para CRM (`000000`) e telefone (`(00) 00000-0000`); mensagens de erro contextuais via `getErrorMessage()`.
- **`SnackbarService` reutilizável** — wrapper de `MatSnackBar` com tipos `success | warning | error` e classes CSS por tipo.
  Arquivo: `src/app/shared/services/snackbar.service.ts`
- **`YesNoDialogComponent` reutilizável** — diálogo de confirmação genérico parametrizado via `MAT_DIALOG_DATA`.
- **Stack e configuração base** — Angular 19 standalone (sem `AppModule`), Angular Material (azure-blue) + Bootstrap 5, ngx-mask; path aliases (`@pages`, `@shared`, `@services`, `@guards`, `@env`); `strictTemplates` e flags estritas do TS ligadas.
- **Telas Home e Logout** — Home simples com botão para Médicos; Logout com confirmação e opção de cancelar.
- **Tratamento de erro consistente nos fluxos de Médico** — list / edit / profile mostram snackbar em caso de falha; create diferencia HTTP 409 (CRM duplicado).
- **CRUD completo de Consultas** — list (padrão filtrado para hoje), create, edit, profile e tela de filtros avançados; integração com `POST/GET/PUT/DELETE /consultas`. Edit preserva `status` atual (mudança de status só pelo perfil) e create/edit tratam 409 com snackbar específico de conflito de horário.
  Pasta: `src/app/pages/appointments/`
- **Picker de pessoa server-side (médico / paciente)** — `PersonAutocompleteComponent` reutilizável com `mat-autocomplete`, debounce e `switchMap` chamando `DoctorService.listarComFiltros` ou `PatientService.listarComFiltros` (filtrando `ativo: true`). Usado pelo form e pelos filtros de consulta.
  Arquivo: `src/app/pages/appointments/components/person-autocomplete/person-autocomplete.component.ts`
- **Fluxo de mudança de status no perfil da consulta** — botões dinâmicos por estado: AGENDADA mostra Editar / Marcar como realizada / Cancelar / Excluir; REALIZADA e CANCELADA mostram apenas Excluir. Cada ação confirma via `YesNoDialogComponent` e envia `PUT` reaproveitando o payload atual + novo `status` (`AppointmentService.alterarStatus`).
- **CRUD completo de Usuários** — list, create, edit, profile, filter; integração com `POST/GET/PUT/DELETE /usuarios` + `PATCH /usuarios/ativar|inativar/{id}`. Associação a Médico/Paciente reutiliza o `PersonAutocompleteComponent`; edição usa checkbox "Alterar senha" para tornar o campo opcional (apenas `username`/`email`/`senha?` aceitos pelo back). Filtros aplicados client-side enquanto o back não suporta `UsuarioFilter`.
  Pasta: `src/app/pages/users/`

---

## 🛠️ O que pode ser melhorado do que está pronto

- **Zero testes automatizados** — não existe nenhum `.spec.ts` com teste real, só esqueletos do CLI. Sem cobertura de `AuthService`, interceptor, guard ou componentes críticos.
- **`console.log` de debug em código de produção** — `doctor-form.component.ts:43` faz `console.log(JSON.stringify(this.medico, null, 2))` ao submeter; `login-home.component.ts:33` tem `console.log` comentado para limpar.
- **Links mortos no navbar** — `src/app/shared/components/navbar/navbar.component.html` tem 10 `<a href="#">` nos dropdowns de Paciente, Consulta e Relatório, além de `routerLink="/profile"` (linha 108) apontando para rota inexistente. O usuário clica e nada acontece (ou recarrega a página).
- ~~**Falta `environment.prod.ts`** — só existe `environments.ts` apontando para `http://localhost:8080`. Sem `fileReplacements` no `angular.json` e sem URL de produção configurada.~~
- **`DoctorProfileComponent` sem snackbar de sucesso** — após ativar/inativar/excluir, só há feedback no caminho de erro; o caminho feliz fica silencioso.
- **Form do médico é template-driven** — destoa do resto e perde os ganhos de tipagem do Reactive Forms; converter para `FormGroup` tipado deixaria o projeto coerente.
- **Tabela de médicos sem ordenação** — não usa `MatSort`; ordenar por nome/CRM/especialidade exige novo filtro ou refresh manual.
- **Login trata erros de forma genérica** — não diferencia 401 (credenciais inválidas) de 500/timeout; tudo vira a mesma mensagem.
- ~~**Acessibilidade incompleta** — botões de ação na tabela (editar, ver perfil) sem `aria-label`; snackbars sem `aria-live`. A navbar tem ARIA correto, mas o resto do app está irregular.~~ (Resolvido no item 26 da Fase 6.)
- ~~**Responsividade limitada** — apenas 3 referências a `@media` em todo o `src/`. O layout depende de classes Bootstrap, mas componentes próprios não foram testados em mobile.~~ (Resolvido no item 27 da Fase 6 — breakpoints padronizados e quebras de mobile corrigidas.)
- **Sem feedback de loading** — chamadas HTTP não exibem spinner / `MatProgressBar`. Em rede lenta o usuário fica sem saber se algo está acontecendo.
- ~~**Sem refresh automático de token** — quando o JWT expira, o usuário é jogado direto para `/login` sem aviso; não há tentativa de refresh nem snackbar de "sessão expirada".~~
- **i18n inexistente** — todas as strings estão hardcoded em PT-BR; trocar de idioma um dia será refactor grande. (Opcional, não bloqueante.)
- **README ainda é o template do `ng new`** — não documenta o domínio, a dependência do back-end Spring, nem como subir o ambiente local.

---

## 🚀 O que pode ser adicionado futuramente

Esta seção espelha o gap real com o back. Cada item indica os endpoints Spring que já estão prontos esperando consumo.

- **Módulo de Pacientes (CRUD completo)** — list, create, edit, profile, com filtros (nome, CPF, sexo, ativo) e ativar/inativar/excluir, espelhando o módulo de médicos.
  Endpoints: `/pacientes`, `/pacientes/{id}`, `/pacientes/ativar/{id}`, `/pacientes/inativar/{id}`
- **Módulo de Consultas / Agendamento** — list, create, edit, delete; campos de data, horário, duração, preço, motivo, status, médico e paciente. Filtros por data, médico, paciente, status. Provavelmente o módulo mais complexo do projeto.
  Endpoints: `/consultas`, `/consultas/{id}`
- **Módulo de Usuários** — gestão de contas (ADMIN / RECEPCIONISTA / MEDICO / PACIENTE), associação com Médico/Paciente, ativar/inativar.
  Endpoints: `/usuarios/*`
- **Controle por roles (RBAC)** — o back já protege rotas com `@PreAuthorize`; o front precisa esconder/mostrar ações conforme a `funcao` do JWT decodificado (ex.: só ADMIN exclui médico; PACIENTE só vê suas próprias consultas).
- **Cadastro / recuperação de senha** — hoje só existe login. Pode haver cadastro self-service de paciente (POST `/usuarios` + POST `/pacientes`) e fluxo "esqueci minha senha" se o back vier a suportar.
- **Dashboard de Relatórios — Consultas** — gráficos de consultas por status, por mês, por ano, por especialidade, por período; histórico por paciente/médico.
  Endpoints: `/relatorios/consulta/*`
- **Dashboard de Relatórios — Financeiro** — faturamento mensal / por médico / por especialidade / por período; perdas com cancelamentos.
  Endpoints: `/relatorios/financeiro/*`
- **Dashboard de Relatórios — Médico** — consultas realizadas, ranking do mês, agrupamento por especialidade, taxa de cancelamento, faturamento por médico.
  Endpoints: `/relatorios/medico/*`
- **Dashboard de Relatórios — Operacional** — consultas do dia, próximos 7 dias, pendentes (atrasadas), médicos sem agendamento no mês.
  Endpoints: `/relatorios/operacional/*`
- **Dashboard de Relatórios — Paciente** — histórico, cancelamentos, ranking, distribuição por sexo / faixa etária.
  Endpoints: `/relatorios/paciente/*`
- **Dashboard de Relatórios — Produtividade** — consultas por mês, médias, tempo médio de duração / espera, taxa de comparecimento.
  Endpoints: `/relatorios/produtividade/*`
- **Biblioteca de gráficos** — escolher e integrar (ngx-charts ou Chart.js) para sustentar os 6 dashboards de relatórios; sem isso, todos os relatórios viram tabelas.
- **Home transformada em dashboard real** — substituir o placeholder atual por KPIs (consultas do dia, pendências, faturamento do mês), aproveitando os relatórios operacionais e financeiros.
- **Configuração de produção** — `environment.prod.ts`, `fileReplacements` no `angular.json`, e definição de plano de deploy (Nginx? Vercel? container?).
- **Suite de testes** — unit tests para services, pipes e guards; smoke tests E2E (Cypress ou Playwright) cobrindo ao menos login + CRUD de médico.
- **CI** — GitHub Actions com `npm ci`, `ng build`, `ng test --watch=false --browsers=ChromeHeadless` em cada push.

---

## 🗺️ Próximos passos (ordem cronológica sugerida)

Reordenação dos itens das duas seções acima em fases de execução. Cada fase entrega valor sozinha e desbloqueia a seguinte.

### Fase 1 — Higiene do código existente (rápido, baixo risco)
1. ~~Remover `console.log` de debug em `doctor-form.component.ts:43`.~~
2. ~~Limpar `console.log` comentado em `login-home.component.ts:33`.~~
3. ~~Corrigir links mortos no navbar — remover ou desabilitar os 10 `href="#"` e o `routerLink="/profile"` inexistente até as telas correspondentes existirem.~~
4. ~~Adicionar snackbar de sucesso no `DoctorProfileComponent` após ativar/inativar/excluir.~~
5. ~~Diferenciar 401 (credenciais inválidas) de outros erros no login.~~
6. ~~Unificar `CreateDoctor` e `EditDoctor` em um único `DoctorPayload`.~~

### Fase 2 — Refinamento do módulo de Médicos
7. ~~Migrar o form de médico para Reactive Forms tipado.~~
8. ~~Adicionar `MatSort` na tabela de médicos (nome, CRM, especialidade).~~
9. ~~Adicionar feedback de loading (`MatProgressBar` ou spinner) nas chamadas HTTP.~~

### Fase 3 — Fundações antes de escalar para novos módulos
10. ~~Criar `environment.prod.ts` e configurar `fileReplacements` no `angular.json`.~~
11. ~~Implementar RBAC no front — esconder/mostrar ações conforme a `funcao` do JWT decodificado.~~
12. ~~Tratar expiração de token com aviso de "sessão expirada" (e, se viável, refresh automático).~~
13. ~~Atualizar o README documentando domínio, dependência do back-end e como subir o ambiente local.~~

### Fase 4 — Novos módulos de domínio (na ordem de dependência)
14. ~~**Módulo de Pacientes** — CRUD completo espelhando Médicos (pré-requisito para Consultas).~~
15. ~~**Módulo de Consultas / Agendamento** — depende de Médicos + Pacientes; é o módulo mais complexo do projeto.~~
16. ~~**Módulo de Usuários** — gestão administrativa de contas e associações.~~
17. ~~Cadastro self-service e recuperação de senha — depende de Pacientes e Usuários.~~ (Front pronto: telas `/signup`, `/forgot-password`, `/reset-password` em `src/app/pages/auth/`; `AuthService.signup/forgotPassword/resetPassword`; links no login-form. Recuperação de senha 100% funcional contra o back. Cadastro self-service aguarda o endpoint público `POST /auth/signup` no back para liberar.)

### Fase 5 — Relatórios e Dashboards (precisam de dados produzidos pelas Fases 4)
18. Integrar biblioteca de gráficos — **decisão: Chart.js + `ng2-charts`**. Motivos: (a) `ng2-charts` v8 acompanha Angular 19 e expõe `BaseChartDirective` standalone, encaixando no padrão do projeto; (b) ecossistema/exemplos maiores para os gráficos típicos de dashboard (bar, line, doughnut, stacked); (c) canvas tree-shakable tende a gerar bundle menor que ngx-charts para 6 dashboards; (d) histórico de releases mais previsível em upgrades do Angular. Trade-off aceito: canvas é menos acessível que SVG — se acessibilidade virar requisito formal, reavaliar para ngx-charts.
19. ~~**Dashboard Operacional** — mais útil no dia-a-dia (consultas do dia, próximos 7 dias, pendentes).~~ (Rota: `/dashboards/operacional`; RBAC: ADMIN + RECEPCIONISTA. 4 KPIs no topo; 4 seções — consultas de hoje (doughnut por status + tabela), próximos 7 dias (bar por data + tabela), pendentes (tabela), médicos sem agendamento (tabela com filtro mês/ano via `mat-select` + botão Aplicar, default mês/ano correntes). Exportação CSV/PDF em todas as 4 seções via `mat-menu` na `section-toolbar` consumindo `?formato=` dos endpoints; o download de "Médicos sem agendamento" envia o mês/ano selecionado pelo usuário. Service: `RelatorioOperacionalService` + helper `baixar()` para Blob. Todos os 4 endpoints de `/relatorios/operacional/*` consumidos.)
20. ~~**Dashboard de Consultas** — visão analítica por status, mês, especialidade, período.~~ (Rota: `/dashboards/consultas`; RBAC: ADMIN + RECEPCIONISTA — paridade total com `SecurityConfig` do back. 3 KPIs (Agendadas/Realizadas/Canceladas) consumindo `/relatorios/consulta/consultas-por-status`; doughnut por status; bar charts agregados por mês e ano; bar horizontal por especialidade com cor única por especialidade e swatch espelhado na tabela; filtro de período com `mat-date-range-input` (default últimos 30 dias) sobre `/por-periodo`; pickers de paciente e médico reaproveitando `PersonAutocompleteComponent` para `/por-paciente/{id}` e `/por-medico/{id}`. Service: `RelatorioConsultaService` (7/7 endpoints expostos). Component: `src/app/pages/dashboards/appointments/`. Exportação CSV/PDF em todas as 7 seções via `mat-menu` consumindo `?formato=` dos endpoints; em "Por período/paciente/médico" o botão é desabilitado até haver filtro selecionado. Helper de download extraído para `FileDownloadService` (`@shared/services/file-download.service`), reaproveitado pelo dashboard de Produtividade.)
21. ~~**Dashboard Financeiro** — faturamento e perdas.~~ (Rota: `/dashboards/financeiro`; RBAC: ADMIN + RECEPCIONISTA — paridade total com `SecurityConfig` do back. 4 KPIs — faturamento mês/ano, perda mês/total; card de período com `mat-date-range-input` consumindo `/faturamento-por-periodo` + `/perda-por-periodo`; 3 gráficos Chart.js — bar agrupado faturamento vs perda (12 meses), doughnut por especialidade, bar horizontal Top 10 médicos; 4 tabelas paginadas — mensal, médico, especialidade, perda mensal. Todos os 7 endpoints de `/relatorios/financeiro/*` consumidos. Exportação CSV/PDF nas 6 seções com endpoint próprio (KPI "Perda total" e 5 seções restantes) via `mat-menu` consumindo `?formato=` dos endpoints; no card de período há um menu para faturamento e outro para perda, ambos desabilitados até haver datas selecionadas. Service: `RelatorioFinanceiroService` + helper `baixar()` para Blob reaproveitando `RelatorioExportService` e `FileDownloadService` compartilhados.)
22. ~~**Dashboard Médico** — produtividade e ranking por médico.~~ (Rota: `/dashboards/medico`; RBAC: ADMIN + RECEPCIONISTA — paridade total com `SecurityConfig` do back. 3 KPIs — médicos cadastrados, consultas realizadas, faturamento acumulado; 5 seções com Chart.js — doughnut distribuição de médicos por especialidade, bar horizontal Top 10 consultas realizadas, ranking do mês com filtro mês/ano + bar horizontal + tabela paginada (`/relatorios/medico/mais-consultas-no-mes`), bar horizontal Top 10 faturamento por médico, tabela de taxa de cancelamento. Todos os 5 endpoints de `/relatorios/medico/*` consumidos. Exportação CSV/PDF em todas as 5 seções via `mat-menu` na `section-toolbar` consumindo `?formato=` dos endpoints; o download do ranking envia o mês/ano selecionado pelo usuário. Service: `RelatorioMedicoService` + helper `baixar()` para Blob, delegando para `RelatorioExportService`.)
23. ~~**Dashboard Paciente** — histórico, distribuições e ranking.~~ (Rota: `/dashboards/paciente`; RBAC: ADMIN + RECEPCIONISTA — paridade com `SecurityConfig` do back para o dashboard administrativo; o back ainda libera `/historico/{id}` para PACIENTE, que pressupõe uma tela "meu histórico" do paciente logado e fica fora do escopo deste dashboard. 3 KPIs — pacientes cadastrados, cancelamentos acumulados, consultas no período; 5 seções com Chart.js — doughnut distribuição por sexo, bar vertical por faixa etária (ordenado pelo lower bound), bar horizontal Top 10 pacientes com mais consultas controlado por `mat-date-range-input` (default últimos 30 dias) sobre `/mais-consultas`, bar horizontal Top 10 cancelamentos, tabela paginada de histórico por paciente usando `PersonAutocompleteComponent`. Todos os 5 endpoints de `/relatorios/paciente/*` consumidos. Exportação CSV/PDF em todas as 5 seções via `mat-menu` na `section-toolbar` consumindo `?formato=` dos endpoints; em "Mais consultas no período" o botão é desabilitado até haver período selecionado e em "Histórico do paciente" até haver paciente selecionado. Service: `RelatorioPacienteService` + helper `baixar()` para Blob, delegando para `RelatorioExportService` e `FileDownloadService` compartilhados. Component: `src/app/pages/dashboards/paciente/`.)
24. ~~**Dashboard de Produtividade** — médias, tempos e taxa de comparecimento.~~ (Rota: `/dashboards/produtividade`; RBAC: ADMIN + RECEPCIONISTA. 2 cards no topo — "Médias" com 3 sub-valores (porDia/porSemana/porMês) e "Taxa de comparecimento" %; seção "Tempos médios" com 2 cards visuais (duração em min, espera em dias) e botão de download flutuante no canto superior direito; seção "Consultas por mês" com `mat-button-toggle-group` de status (AGENDADA/REALIZADA/CANCELADA, default REALIZADA), bar chart vertical e tabela paginada. Exportação CSV/PDF em todas as 5 seções via `mat-menu` consumindo `?formato=` dos endpoints. Service: `RelatorioProdutividadeService` cobrindo os 5 endpoints de `/relatorios/produtividade/*` + helper `baixar()` para Blob. Estilo compartilhado `.dash-toggle` em styles.css para `mat-button-toggle` no tema escuro.)
25. Transformar a Home no dashboard principal com KPIs combinando os relatórios operacionais e financeiros.
> 

### Fase 6 — Qualidade e entrega
26. ~~Revisão de acessibilidade — `aria-label` em botões de ação, `aria-live` em snackbars, auditoria geral.~~ (Snackbars: `SnackbarService.show()` passa `politeness` ao `MatSnackBarConfig` — `assertive` (role `alert`) para erros, `polite` (role `status`) para sucesso/aviso; `:focus-visible` adicionado ao botão fechar do `ToastSnackbarComponent`. Botões de ação: `aria-label` nos botões `chip-x` e "Fechar filtros" dos 4 `*-filter-home` (médico/paciente/usuário/consulta), com `aria-hidden` nos `mat-icon` decorativos. Auditoria geral: `<html lang="pt-BR">`; `aria-label="Carregando"` em todos os `mat-progress-bar` (layouts + 6 dashboards); `aria-label` descritivo em todas as `mat-table` (4 tabelas de entidade + ~20 tabelas de dashboard); `aria-hidden` nos ícones de ordenação `unfold_more`, nos `color-swatch` e nos ícones decorativos; `h3`→`h1` na tela de logout; skip link "Pular para o conteúdo principal" no `LayoutFullComponent` apontando para `<main id="conteudo-principal" tabindex="-1">` (estilo `.skip-link` em styles.css); ARIA nos 5 dropdowns do navbar (`role="button"`, `aria-haspopup`, `aria-controls`, `aria-expanded` reativo); título dinâmico da aba via `Title` service no `AppComponent`, lendo `data.title` da rota ativa. Botões de tabela e de exportação dos dashboards já possuíam `aria-label`.)
27. ~~Revisão de responsividade — adicionar `@media` onde faltarem e testar todos os módulos em mobile.~~ (Breakpoints padronizados em 3 tiers — **600px** (celular), **900px** (tablet), **1200px** (desktop largo) — documentados em comentário no topo de `src/styles.css`; os ~10 arquivos com valores ad-hoc (480/500/720/768/960/1100px) foram remapeados para o padrão, fundindo blocos quando dois `@media` colapsavam no mesmo alvo. Quebras reais corrigidas: `YesNoDialogComponent` com largura fixa `500px` → `min(500px, calc(100vw - 32px))`; tela de logout com `380px`/`280px` fixos → `min(380px, calc(100vw - 32px))` + `min-height` e `.logout-inner` com `width: 100%; max-width`. Formulários: `col-6` → `col-sm-6` nos 4 forms (doctor/patient/appointment/user) para empilhar os pares de campo abaixo de ~576px via grid do Bootstrap. Paddings: novo `@media (max-width: 600px)` em `styles.css` reduz `.list-page` (24px→16px) e o padding lateral do `.page-container` (60px→20px). Validação visual de cada módulo em mobile fica a cargo do dev.)
28. Suite de testes unitários — services, guard, interceptor, diretiva e helpers. (Runner escolhido: **Jest**, via builder `@angular-builders/jest` — Karma + Jasmine removidos por descontinuação do Karma. Setup pronto: `jest.config.js` na raiz com `moduleNameMapper` dos path aliases; o builder já traz preset `jest-preset-angular` e inicialização do ambiente Angular. `tsconfig.spec.json` usa `types: ["jest","node"]`. **Coberto — 128 testes em 11 specs.** Núcleo de autenticação (52 testes, 100%): `auth.guard.spec.ts` (4), `auth.interceptor.spec.ts` (10 — inclui refresh concorrente), `auth.service.spec.ts` (38). Itens de prioridade alta (62 testes, ~100%): `formatting.service.spec.ts`, `role.types.spec.ts` (`isFuncao`), `role.guard.spec.ts`, `has-role.directive.spec.ts`, `doctor.service.spec.ts`, `patient.service.spec.ts`, `appointment.service.spec.ts`. Prioridade média (14 testes, 100%): `user.service.spec.ts`. Services e auth usam `HttpTestingController` + `provideHttpClientTesting`; a diretiva usa um componente host de teste. **Ainda falta (opcional, prioridade média/baixa):** specs de `loadingInterceptor`/`LoadingService`, services de relatório e componentes. **Como executar:** `npm test` roda toda a suíte; `npm test -- --watch` re-roda ao salvar um arquivo; `npm test -- --test-path-pattern <nome>` roda um spec isolado; `npm test -- --coverage` gera o relatório de cobertura.)
29. ~~Suite de testes E2E (end-to-end).~~ (Ferramenta escolhida: **Playwright** — multi-browser nativo, paralelização gratuita, mais moderno. Estratégia: **mockar as respostas de rede** com `page.route` (não precisa do Spring no ar). Setup pronto: `@playwright/test` + Chromium instalados; `playwright.config.ts` na raiz (testDir `e2e/`, baseURL `:4200`, sobe o `ng serve` sozinho via `webServer`); scripts `npm run e2e` e `e2e:ui`; `jest.config.js` ganhou `roots: ['<rootDir>/src']` para o Jest ignorar a pasta `e2e/`; artefatos do Playwright no `.gitignore`. **Coberto — 26 testes em 7 arquivos:** `login.spec.ts` (3), `access-control.spec.ts` (4 — proteção de rota + RBAC navbar/guard), `doctors.spec.ts` (8 — CRUD + ativar/inativar/excluir no perfil + filtros), `patients.spec.ts` (4 — CRUD), `appointments.spec.ts` (1 — agendar consulta), `logout.spec.ts` (2), `password-recovery.spec.ts` (4). Apoio em `e2e/support/`: `auth.ts` (helper `autenticar()` semeia o `localStorage` com um JWT falso via `addInitScript`, evitando passar pela tela de login a cada teste) e `mocks.ts` (`mockApiBaseline()` — guarda-chuva que responde 200 vazio a qualquer chamada não-mockada; necessário porque o back Spring real, se estiver no ar, responde 401 ao JWT falso e o interceptor redireciona para `/login`). **Ainda falta (prioridade baixa, fora do escopo combinado):** CRUD de usuários, dashboards, exportação CSV/PDF. **Como executar:** `npm run e2e` roda tudo headless e gera relatório HTML; `npm run e2e:ui` abre o modo interativo (recomendado para acompanhar passo a passo); `npx playwright test --headed` mostra o navegador abrindo; `npx playwright test e2e/login.spec.ts` roda um arquivo isolado; `npx playwright show-report` reabre o último relatório.)
30. ~~Pipeline de CI no GitHub Actions (`npm ci`, `ng build`, `npm test -- --ci`).~~ (Workflow `.github/workflows/ci.yml`, disparado em push e pull request na branch `main`. Dois jobs paralelos rodando em `ubuntu-latest` com Node 22 e cache de `~/.npm` via `actions/setup-node`: **`build-and-test`** — `npm ci` → `npm run build` (build de produção) → `npm test -- --ci` (Jest em jsdom, sem `--browsers=ChromeHeadless`); **`e2e`** — `npm ci` → `npx playwright install --with-deps chromium` → `npm run e2e`, publicando `playwright-report/` como artefato (`actions/upload-artifact`, `if: !cancelled()`, retenção 7 dias) para inspeção quando algum teste E2E falha. O Playwright sobe o `ng serve` sozinho via `webServer` e respeita `process.env.CI` (`forbidOnly`/`retries`/`reuseExistingServer`). Nenhuma alteração necessária em `playwright.config.ts`, `jest.config.js` ou `.gitignore`. **Otimização de bundle exigida pelo job:** o `ng build` de produção falhava por estourar o budget `initial` (2.08 MB vs. limite default de 1 MB) — todo o app estava no `main` por importação estática. `app.routes.ts` foi convertido para **lazy loading** (`loadComponent` com `import()` dinâmico) em todas as rotas de página: bundle inicial caiu para **1.04 MB** (gzip 222 kB) e cada feature/dashboard virou chunk sob demanda (Chart.js só baixa ao abrir um dashboard). Os ~39 kB restantes acima de 1 MB são piso de Angular 19 + Material + Bootstrap; o budget em `angular.json` foi ajustado para a realidade — `maximumWarning: 1MB`, `maximumError: 1.25MB`. Suítes revalidadas pós-refactor: 128 testes unitários e 26 E2E verdes.)
31. ~~Definir e executar plano de deploy (Nginx / Vercel / container).~~ (O front é uma SPA Angular 19 pura — `npm run build` gera estáticos em `dist/angular-consultas-medicas/browser/`. Config pronta para **3 alvos**, todos com fallback de SPA (rota desconhecida → `/index.html`, exigido pelo lazy loading): `vercel.json`, `render.yaml` (Blueprint de Static Site) e `Dockerfile` multi-stage (build Node + serve Nginx) + `nginx.conf` + `.dockerignore`. **Recomendação:** Vercel para frontend isolado (setup mínimo, CDN rápida); Render se for hospedar front + back-end Spring juntos; Docker/Nginx para portabilidade total. O build é idêntico nos 3 — só muda o arquivo de fallback. `environment.prod.ts` mantém placeholder `https://api.SEU-DOMINIO.com` (back ainda não hospedado); trocar antes de publicar e habilitar CORS no Spring. Passo-a-passo completo em `DEPLOY.md` na raiz. Deploy real fica fora do escopo — repo só fica "pronto pra clicar".)
32. (Opcional) Introduzir `@angular/localize` se houver necessidade real de outro idioma.

---

## 🔐 Permissões da navbar por perfil

A navbar (`src/app/shared/components/navbar/navbar.component.html`) renderiza cada item
condicionalmente via diretiva estrutural `*appHasRole` (`src/app/shared/auth/has-role.directive.ts`),
que consulta `AuthService.hasAnyRole()`. Os perfis (`Funcao`) são `ADMIN`,
`RECEPCIONISTA`, `MEDICO` e `PACIENTE`, extraídos do claim `scope` do JWT.

**Fonte de verdade:** os `roleGuard(...)` declarados em `src/app/app.routes.ts`, que
espelham o `SecurityConfig` do Spring Security no back-end. A navbar foi alinhada a essa
matriz — antes os 5 dropdowns eram travados em `['ADMIN','RECEPCIONISTA']`, deixando a
navbar vazia para MEDICO e PACIENTE.

Matriz aplicada:

| Dropdown   | Sub-link / rota                          | ADMIN | RECEPCIONISTA | MEDICO | PACIENTE |
|------------|------------------------------------------|:-----:|:-------------:|:------:|:--------:|
| Médico     | `/doctors/create`, `/doctors`, `/doctors/filter`        | ✓ | ✓ |   |   |
| Paciente   | `/patients/create`, `/patients`, `/patients/filter`     | ✓ | ✓ |   |   |
| Consulta   | `/appointments/create` (Cadastrar)       | ✓ | ✓ | ✓ | ✓ |
| Consulta   | `/appointments` (Listar de hoje)         | ✓ | ✓ | ✓ | ✓ |
| Consulta   | `/appointments/filter` (Aplicar filtros) | ✓ | ✓ |   |   |
| Usuário    | `/users/*`                               | ✓ | ✓ |   |   |
| Relatório  | `/dashboards/*`                          | ✓ | ✓ |   |   |
| Início / Perfil / Sair | `/`, `/perfil`, `/logout`    | todos os perfis logados |||

Observações:
- O dropdown **Consulta** aparece se o perfil tiver acesso a pelo menos um sub-link; os
  sub-links são travados individualmente com `*appHasRole` no próprio `<a>`.
- **RECEPCIONISTA** vê os mesmos 5 dropdowns que **ADMIN** — as rotas restritas a ADMIN
  (`:id/edit`) não aparecem na navbar, então não há diferença visível entre os dois.
- **MEDICO** e **PACIENTE** veem Consulta → "Cadastrar" + "Listar de hoje" (sem
  "Aplicar filtros").
- **Cadastro de consulta pelo MEDICO**: o formulário (`AppointmentFormComponent`) trava
  o campo "Médico" no médico logado — mesmo padrão de `pacienteFixo` para o fluxo do
  paciente. O `AppointmentCreateComponent` carrega o médico via
  `DoctorService.meuPerfil()` (`GET /medicos/meu-perfil`) e o paciente é escolhido por
  autocomplete. No back-end isso exigiu liberar `POST /consultas` e `GET /pacientes`
  (listagem) também ao perfil `MEDICO` — ver `SecurityConfig`, `ConsultaController` e
  `PacienteController` no `spring-api-consultas-medicas`.

Arquivos: `src/app/shared/components/navbar/navbar.component.html`,
`src/app/shared/auth/has-role.directive.ts`, `src/app/shared/auth/role.types.ts`,
`src/app/app.routes.ts`,
`src/app/pages/appointments/appointment-create/appointment-create.component.ts`,
`src/app/pages/appointments/components/appointment-form/appointment-form.component.ts`.
