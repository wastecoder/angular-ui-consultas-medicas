import { Page } from '@playwright/test';

/**
 * Resposta vazia no formato `PageResponse` do back (listas paginadas).
 */
export const PAGINA_VAZIA = {
  content: [] as unknown[],
  totalElements: 0,
  totalPages: 0,
  size: 0,
  number: 0,
};

/**
 * Intercepta QUALQUER chamada à API (localhost:8080) e responde 200 vazio.
 *
 * Por que isso é necessário: o back-end Spring real pode estar no ar e, como o
 * JWT dos testes é falso, ele responde 401 — o que faria o `authInterceptor`
 * redirecionar para /login no meio do teste. Este "guarda-chuva" garante que
 * nenhuma chamada não-mockada quebre o teste.
 *
 * Os testes registram mocks específicos DEPOIS de chamar esta função: o
 * Playwright dá precedência às rotas registradas por último.
 */
export async function mockApiBaseline(page: Page): Promise<void> {
  await page.route(/localhost:8080\//, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(PAGINA_VAZIA),
    })
  );
}

/** Monta um `PageResponse` com o conteúdo informado. */
export function pagina<T>(content: T[]) {
  return {
    content,
    totalElements: content.length,
    totalPages: 1,
    size: 10,
    number: 0,
  };
}
