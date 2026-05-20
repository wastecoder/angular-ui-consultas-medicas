import { test, expect, Route } from '@playwright/test';
import { autenticar } from './support/auth';
import { mockApiBaseline, pagina } from './support/mocks';

// Teste E2E do agendamento de consulta — o fluxo de formulário mais complexo
// do app (datepicker, autocomplete de pessoas, campos com máscara).

const medico = {
  id: 1,
  nome: 'Dra. Ana Souza',
  crmSigla: 'SP',
  crmDigitos: '123456',
  especialidade: 'CARDIOLOGIA',
  email: 'ana@clinica.com',
  telefone: '11999998888',
  ativo: true,
};
const paciente = {
  id: 2,
  nome: 'João Silva',
  cpf: '12345678900',
  sexo: 'MASCULINO',
  dataNascimento: '1990-01-01',
  email: 'joao@email.com',
  telefone: '11988887777',
  ativo: true,
};

const json = (route: Route, corpo: unknown) =>
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(corpo),
  });

/** Uma data futura em dia útil, no formato dd/mm/aaaa (o form bloqueia fins de semana). */
function proximoDiaUtil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

test.describe('Agendamento de consulta', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
    await autenticar(page, 'ADMIN');
  });

  test('agendar uma consulta preenchendo o formulário completo', async ({ page }) => {
    // Autocomplete de médico e de paciente chamam estes endpoints ao digitar.
    await page.route(/\/medicos(\?|$)/, (route) => json(route, pagina([medico])));
    await page.route(/\/pacientes(\?|$)/, (route) => json(route, pagina([paciente])));
    // POST cadastra a consulta; GET (após o redirect) lista.
    await page.route(/\/consultas(\?|$)/, (route) =>
      route.request().method() === 'POST'
        ? json(route, { id: 99 })
        : json(route, pagina([]))
    );

    await page.goto('/appointments/create');

    // Dados da consulta.
    await page.getByLabel('Data do atendimento').fill(proximoDiaUtil());
    await page.getByLabel('Horário', { exact: true }).fill('10:00');

    await page.getByLabel('Duração').click();
    await page.getByRole('option', { name: '30 min' }).click();

    await page.getByLabel('Preço').fill('150');

    // Participantes — campos de autocomplete: digitar e escolher da lista.
    await page.getByLabel('Médico').fill('Ana');
    await page.getByRole('option', { name: 'Dra. Ana Souza' }).click();

    await page.getByLabel('Paciente').fill('João');
    await page.getByRole('option', { name: 'João Silva' }).click();

    await page.getByLabel('Motivo').fill('Consulta de rotina');

    await page.getByRole('button', { name: 'Salvar' }).click();

    // Após cadastrar, a aplicação redireciona para a lista de consultas.
    await expect(page).toHaveURL(/\/appointments$/);
  });
});
