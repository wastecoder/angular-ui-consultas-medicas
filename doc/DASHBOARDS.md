# Dashboards — Front-end Consultas Médicas

A aplicação tem **seis dashboards gerenciais** que consomem os endpoints de relatório
do back-end (`/relatorios/*`). Todos ficam sob `/dashboards/*`, restritos aos perfis
**ADMIN** e **RECEPCIONISTA**, e são carregados em lazy loading.

## Visão geral

| Dashboard | Rota | Família de relatórios |
|---|---|---|
| Operacional | `/dashboards/operacional` | `/relatorios/operacional` |
| Financeiro | `/dashboards/financeiro` | `/relatorios/financeiro` |
| Consultas | `/dashboards/consultas` | `/relatorios/consulta` |
| Médico | `/dashboards/medico` | `/relatorios/medico` |
| Paciente | `/dashboards/paciente` | `/relatorios/paciente` |
| Produtividade | `/dashboards/produtividade` | `/relatorios/produtividade` |

## Convenções

- **Gráficos** com Chart.js via `ng2-charts` (`BaseChartDirective`). Os componentes
  são standalone, com `ChangeDetectionStrategy.OnPush` e estado em `signal`/`computed`.
- O Chart.js não lê variáveis CSS — as cores de texto e grade vêm do
  `ThemeService.chartColors()`, então os gráficos se redesenham ao trocar de tema.
- As listas usam `PageResponse<T>` com paginação no servidor (`pagina`/`tamanho`).
- Cada serviço de relatório (`services/apis/relatorio-*`) expõe um método `baixar`
  para exportação em CSV/PDF — ver a seção **Exportação** ao final.

## Operacional — `/dashboards/operacional`

Visão do dia a dia da clínica, em quatro blocos:

| Bloco | Endpoint |
|---|---|
| Consultas de hoje, por status (gráfico de rosca) | `GET /relatorios/operacional/consultas-por-data` |
| Consultas dos próximos 7 dias (gráfico de barras) | `GET /relatorios/operacional/consultas-proximos-7-dias` |
| Consultas pendentes | `GET /relatorios/operacional/consultas-pendentes` |
| Médicos sem agendamento (filtro por mês/ano) | `GET /relatorios/operacional/medicos-sem-agendamento` |

## Financeiro — `/dashboards/financeiro`

Faturamento e perdas com cancelamentos.

| Indicador | Endpoint |
|---|---|
| Faturamento mensal | `GET /relatorios/financeiro/faturamento-mensal` |
| Faturamento por médico | `GET /relatorios/financeiro/faturamento-por-medico` |
| Faturamento por especialidade | `GET /relatorios/financeiro/faturamento-por-especialidade` |
| Faturamento por período | `GET /relatorios/financeiro/faturamento-por-periodo` |
| Perdas com cancelamentos | `GET /relatorios/financeiro/perdas-com-cancelamentos` |
| Perda mensal com cancelamentos | `GET /relatorios/financeiro/perda-mensal-com-cancelamentos` |
| Perda por período | `GET /relatorios/financeiro/perda-por-periodo` |

## Consultas — `/dashboards/consultas`

Distribuição das consultas por diferentes recortes.

| Indicador | Endpoint |
|---|---|
| Consultas por status | `GET /relatorios/consulta/consultas-por-status` |
| Consultas por mês | `GET /relatorios/consulta/por-mes` |
| Consultas por ano | `GET /relatorios/consulta/por-ano` |
| Consultas por especialidade | `GET /relatorios/consulta/por-especialidade` |
| Consultas por período | `GET /relatorios/consulta/por-periodo` |
| Consultas por paciente | `GET /relatorios/consulta/por-paciente/{id}` |
| Consultas por médico | `GET /relatorios/consulta/por-medico/{id}` |

## Médico — `/dashboards/medico`

Desempenho do corpo clínico.

| Indicador | Endpoint |
|---|---|
| Consultas realizadas por médico | `GET /relatorios/medico/consultas-realizadas` |
| Médicos com mais consultas no mês | `GET /relatorios/medico/mais-consultas-no-mes` |
| Médicos por especialidade | `GET /relatorios/medico/por-especialidade` |
| Taxa de cancelamento por médico | `GET /relatorios/medico/taxa-cancelamento` |
| Faturamento por médico | `GET /relatorios/medico/faturamento` |

## Paciente — `/dashboards/paciente`

Perfil e histórico da base de pacientes.

| Indicador | Endpoint |
|---|---|
| Distribuição por sexo | `GET /relatorios/paciente/distribuicao-sexo` |
| Distribuição por faixa etária | `GET /relatorios/paciente/distribuicao-faixa-etaria` |
| Pacientes com mais consultas | `GET /relatorios/paciente/mais-consultas` |
| Cancelamentos por paciente | `GET /relatorios/paciente/cancelamentos` |
| Histórico de consultas do paciente | `GET /relatorios/paciente/historico/{idPaciente}` |

## Produtividade — `/dashboards/produtividade`

Eficiência do atendimento.

| Indicador | Endpoint |
|---|---|
| Consultas por mês, por status | `GET /relatorios/produtividade/consultas-por-mes` |
| Média de consultas | `GET /relatorios/produtividade/media-consultas` |
| Tempo médio de duração | `GET /relatorios/produtividade/tempo-medio-duracao` |
| Tempo médio de espera | `GET /relatorios/produtividade/tempo-medio-espera` |
| Taxa de comparecimento | `GET /relatorios/produtividade/taxa-comparecimento` |

## Exportação

Cada bloco de relatório pode ser exportado em **CSV** ou **PDF**. O fluxo:

1. O serviço de relatório chama `baixar(path, formato, extraParams)`, que delega ao
   `RelatorioExportService`.
2. Este monta `GET {baseUrl}/{path}?formato=CSV|PDF` (mais os parâmetros extras) e
   pede a resposta como `Blob` (`responseType: 'blob'`).
3. O `FileDownloadService.salvar(blob, nomeArquivo)` dispara o download no navegador.

O formato é o tipo `FormatoExportacao = 'CSV' | 'PDF'`
(`shared/models/formato-exportacao.ts`).
