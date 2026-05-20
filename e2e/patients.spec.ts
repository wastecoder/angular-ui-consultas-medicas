import { test, expect, Route } from '@playwright/test';
import { autenticar } from './support/auth';
import { mockApiBaseline, pagina } from './support/mocks';

// Testes E2E do módulo de Pacientes: CRUD (espelha o módulo de Médicos).

const pacienteAtivo = {
  id: 1,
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

test.describe('Pacientes', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
    await autenticar(page, 'ADMIN');
  });

  test('criar um paciente e vê-lo na lista', async ({ page }) => {
    await page.route(/\/pacientes(\?|$)/, (route) =>
      route.request().method() === 'POST'
        ? json(route, pacienteAtivo)
        : json(route, pagina([pacienteAtivo]))
    );

    await page.goto('/patients/create');
    await page.getByLabel('Nome').fill('João Silva');
    await page.getByLabel('Email').fill('joao@email.com');
    await page.getByLabel('CPF').fill('12345678900');

    await page.getByLabel('Sexo').click();
    await page.getByRole('option', { name: 'Masculino' }).click();

    await page.getByLabel('Telefone').fill('11988887777');
    await page.getByLabel('Data de nascimento').fill('01/01/1990');

    await page.getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL(/\/patients$/);
    await expect(page.getByText('João Silva')).toBeVisible();
  });

  test('a lista exibe os pacientes retornados pelo back', async ({ page }) => {
    const paciente2 = { ...pacienteAtivo, id: 2, nome: 'Maria Santos' };
    await page.route(/\/pacientes(\?|$)/, (route) =>
      json(route, pagina([pacienteAtivo, paciente2]))
    );

    await page.goto('/patients');
    await expect(page.getByText('João Silva')).toBeVisible();
    await expect(page.getByText('Maria Santos')).toBeVisible();
  });

  test('editar um paciente e ser levado ao perfil atualizado', async ({ page }) => {
    let paciente = { ...pacienteAtivo };
    await page.route(/\/pacientes\/1(\?|$)/, async (route) => {
      if (route.request().method() === 'PUT') {
        const body = JSON.parse(route.request().postData() ?? '{}');
        paciente = { ...paciente, ...body };
      }
      await json(route, paciente);
    });

    await page.goto('/patients/1/edit');
    const nome = page.getByLabel('Nome');
    await expect(nome).toHaveValue('João Silva');

    await nome.fill('João Silva Editado');
    await page.getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL(/\/patients\/1\/profile/);
    await expect(page.locator('h1.name')).toHaveText('João Silva Editado');
  });

  test('o perfil exibe os dados do paciente', async ({ page }) => {
    await page.route(/\/pacientes\/1(\?|$)/, (route) => json(route, pacienteAtivo));

    await page.goto('/patients/1/profile');
    await expect(page.locator('h1.name')).toHaveText('João Silva');
    await expect(page.getByText('joao@email.com')).toBeVisible();
  });
});
