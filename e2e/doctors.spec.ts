import { test, expect, Route } from '@playwright/test';
import { autenticar } from './support/auth';
import { mockApiBaseline, pagina } from './support/mocks';

// Testes E2E do módulo de Médicos: CRUD, ações no perfil e filtros.
// Todos rodam logados como ADMIN (perfil com acesso total ao módulo).

const medicoAtivo = {
  id: 1,
  nome: 'Dra. Ana Souza',
  crmSigla: 'SP',
  crmDigitos: '123456',
  especialidade: 'CARDIOLOGIA',
  email: 'ana@clinica.com',
  telefone: '11999998888',
  ativo: true,
};
const medicoInativo = { ...medicoAtivo, ativo: false };

// Responde uma chamada com JSON 200.
const json = (route: Route, corpo: unknown) =>
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(corpo),
  });

test.describe('Médicos', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
    await autenticar(page, 'ADMIN');
  });

  test('criar um médico e vê-lo na lista', async ({ page }) => {
    // O endpoint /medicos: POST cadastra, GET devolve a lista (já com o novo).
    await page.route(/\/medicos(\?|$)/, (route) =>
      route.request().method() === 'POST'
        ? json(route, medicoAtivo)
        : json(route, pagina([medicoAtivo]))
    );

    await page.goto('/doctors/create');
    await page.getByLabel('Nome').fill('Dra. Ana Souza');
    await page.getByLabel('Email').fill('ana@clinica.com');
    await page.getByLabel('Telefone').fill('11999998888');

    // mat-select: clicar abre o painel; a opção é um `role=option`.
    await page.getByLabel('CRM Sigla').click();
    await page.getByRole('option', { name: 'SP', exact: true }).click();

    await page.getByLabel('CRM Dígitos').fill('123456');

    await page.getByLabel('Especialidade').click();
    await page.getByRole('option', { name: 'Cardiologia' }).click();

    await page.getByRole('button', { name: 'Salvar' }).click();

    // Após cadastrar, a aplicação redireciona para a lista de médicos.
    await expect(page).toHaveURL(/\/doctors$/);
    await expect(page.getByText('Dra. Ana Souza')).toBeVisible();
  });

  test('a lista exibe os médicos retornados pelo back', async ({ page }) => {
    const medico2 = { ...medicoAtivo, id: 2, nome: 'Dr. Bruno Lima' };
    await page.route(/\/medicos(\?|$)/, (route) =>
      json(route, pagina([medicoAtivo, medico2]))
    );

    await page.goto('/doctors');
    await expect(page.getByText('Dra. Ana Souza')).toBeVisible();
    await expect(page.getByText('Dr. Bruno Lima')).toBeVisible();
  });

  test('editar um médico e ser levado ao perfil atualizado', async ({ page }) => {
    // Mock com estado: o GET reflete o que o PUT alterou.
    let medico = { ...medicoAtivo };
    await page.route(/\/medicos\/1(\?|$)/, async (route) => {
      if (route.request().method() === 'PUT') {
        const body = JSON.parse(route.request().postData() ?? '{}');
        medico = { ...medico, ...body };
      }
      await json(route, medico);
    });

    await page.goto('/doctors/1/edit');
    const nome = page.getByLabel('Nome');
    await expect(nome).toHaveValue('Dra. Ana Souza'); // formulário pré-preenchido

    await nome.fill('Dra. Ana Souza Editada');
    await page.getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL(/\/doctors\/1\/profile/);
    await expect(page.locator('h1.name')).toHaveText('Dra. Ana Souza Editada');
  });

  test('o perfil exibe os dados do médico', async ({ page }) => {
    await page.route(/\/medicos\/1(\?|$)/, (route) => json(route, medicoAtivo));

    await page.goto('/doctors/1/profile');
    await expect(page.locator('h1.name')).toHaveText('Dra. Ana Souza');
    await expect(page.getByText('ana@clinica.com')).toBeVisible();
  });

  test('inativar um médico pelo perfil', async ({ page }) => {
    await page.route(/\/medicos\/1(\?|$)/, (route) => json(route, medicoAtivo));
    await page.route(/\/medicos\/inativar\/1/, (route) => json(route, {}));

    await page.goto('/doctors/1/profile');
    await page.getByRole('button', { name: 'Inativar' }).click();
    // Diálogo de confirmação (YesNoDialogComponent).
    await page.getByRole('button', { name: 'Sim, inativar' }).click();

    await expect(page.getByText(/inativado com sucesso/i)).toBeVisible();
  });

  test('ativar um médico inativo pelo perfil', async ({ page }) => {
    await page.route(/\/medicos\/1(\?|$)/, (route) => json(route, medicoInativo));
    await page.route(/\/medicos\/ativar\/1/, (route) => json(route, {}));

    await page.goto('/doctors/1/profile');
    // `exact: true` evita conflito com o botao "Ativar tema escuro" do footer.
    await page.getByRole('button', { name: 'Ativar', exact: true }).click();
    await page.getByRole('button', { name: 'Sim, ativar' }).click();

    await expect(page.getByText(/ativado com sucesso/i)).toBeVisible();
  });

  test('excluir um médico inativo pelo perfil', async ({ page }) => {
    // /medicos/1 responde GET (perfil) e DELETE (exclusão).
    await page.route(/\/medicos\/1(\?|$)/, (route) =>
      route.request().method() === 'DELETE'
        ? json(route, {})
        : json(route, medicoInativo)
    );
    // /medicos para o redirect à lista após excluir.
    await page.route(/\/medicos(\?|$)/, (route) => json(route, pagina([])));

    await page.goto('/doctors/1/profile');
    await page.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('button', { name: 'Sim, excluir' }).click();

    await expect(page).toHaveURL(/\/doctors$/);
  });

  test('aplicar um filtro de nome na lista de médicos', async ({ page }) => {
    await page.route(/\/medicos(\?|$)/, (route) => json(route, pagina([medicoAtivo])));

    await page.goto('/doctors/filter');
    await page.getByRole('button', { name: 'Filtros' }).click();
    await page.locator('input.bar-input-nome').fill('Ana');

    // A chamada de listagem deve sair com o filtro de nome aplicado.
    const filtroAplicado = page.waitForRequest((req) =>
      req.url().includes('nome=Ana')
    );
    await page.getByRole('button', { name: 'Filtrar' }).click();
    await filtroAplicado;

    // O chip do filtro aplicado aparece na barra.
    await expect(page.locator('span.chip-name')).toContainText('Ana');
  });
});
