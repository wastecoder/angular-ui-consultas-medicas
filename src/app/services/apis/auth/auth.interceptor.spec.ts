import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { LoginResponse } from './auth.models';
import { SnackbarService } from '@shared/services/snackbar.service';

// O `authInterceptor` é um interceptor funcional (HttpInterceptorFn). Em vez de
// chamá-lo na mão, nós o registramos no pipeline HTTP de verdade com
// `withInterceptors([...])` e usamos o `HttpTestingController` para simular o
// servidor: interceptamos cada requisição, conferimos headers/URL e devolvemos
// a resposta (ou o erro) que o cenário precisa — sem back-end real.
describe('authInterceptor', () => {
  // Dublês das 3 dependências que o interceptor injeta via `inject()`.
  let auth: {
    getToken: jest.Mock;
    getRefreshToken: jest.Mock;
    refresh: jest.Mock;
    clearSession: jest.Mock;
  };
  let router: { navigate: jest.Mock };
  let snackbar: { show: jest.Mock };

  let http: HttpClient;
  let httpMock: HttpTestingController;

  // Resposta padrão de um refresh bem-sucedido.
  const respostaRefresh: LoginResponse = {
    accessToken: 'token-novo',
    refreshToken: 'refresh-novo',
    expiresIn: 3600,
    tokenType: 'Bearer',
  };

  beforeEach(() => {
    auth = {
      getToken: jest.fn(),
      getRefreshToken: jest.fn(),
      refresh: jest.fn(),
      clearSession: jest.fn(),
    };
    router = { navigate: jest.fn() };
    snackbar = { show: jest.fn() };

    TestBed.configureTestingModule({
      providers: [
        // Registra o HttpClient com o interceptor sob teste...
        provideHttpClient(withInterceptors([authInterceptor])),
        // ...e troca o back-end real pelo back-end de teste (controlável).
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: SnackbarService, useValue: snackbar },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  // `verify()` falha o teste se sobrou alguma requisição sem resposta — garante
  // que cada teste completou seus fluxos e não vazou estado para o próximo.
  // (O interceptor guarda estado de módulo — `isRefreshing` — que se auto-reseta
  // quando o fluxo de refresh termina; por isso todo fluxo precisa ser concluído.)
  afterEach(() => {
    httpMock.verify();
  });

  it('anexa o header Authorization quando há token e a rota não é de auth', () => {
    auth.getToken.mockReturnValue('token-abc');

    http.get('/api/medicos').subscribe();

    // `expectOne` localiza a requisição que saiu e falha se houver 0 ou +1.
    const req = httpMock.expectOne('/api/medicos');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-abc');
    req.flush({}); // responde 200 para encerrar a requisição
  });

  it('não anexa header quando não há token', () => {
    auth.getToken.mockReturnValue(null);

    http.get('/api/medicos').subscribe();

    const req = httpMock.expectOne('/api/medicos');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('não anexa Bearer nas requisições de /auth/login', () => {
    // Mesmo havendo token disponível, /auth/login é rota de bypass.
    auth.getToken.mockReturnValue('token-abc');

    http.post('/auth/login', {}).subscribe();

    const req = httpMock.expectOne('/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('não anexa Bearer nas requisições de /auth/refresh', () => {
    auth.getToken.mockReturnValue('token-abc');

    http.post('/auth/refresh', {}).subscribe();

    const req = httpMock.expectOne('/auth/refresh');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('anexa Bearer nas requisições de /auth/logout (caso especial)', () => {
    auth.getToken.mockReturnValue('token-abc');

    http.post('/auth/logout', {}).subscribe();

    const req = httpMock.expectOne('/auth/logout');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-abc');
    req.flush({});
  });

  it('em 401 com refresh token, renova e repete a requisição com o token novo', () => {
    auth.getToken.mockReturnValue('token-velho');
    auth.getRefreshToken.mockReturnValue('refresh-abc');
    auth.refresh.mockReturnValue(of(respostaRefresh));

    let respostaFinal: unknown;
    http.get('/api/medicos').subscribe((r) => (respostaFinal = r));

    // 1ª tentativa: sai com o token velho e o servidor responde 401.
    const req1 = httpMock.expectOne('/api/medicos');
    expect(req1.request.headers.get('Authorization')).toBe('Bearer token-velho');
    req1.flush('nao autorizado', { status: 401, statusText: 'Unauthorized' });

    // O interceptor chamou refresh e repetiu a requisição com o token novo.
    expect(auth.refresh).toHaveBeenCalledTimes(1);
    const req2 = httpMock.expectOne('/api/medicos');
    expect(req2.request.headers.get('Authorization')).toBe('Bearer token-novo');
    req2.flush({ ok: true });

    // O `subscribe` original recebe a resposta da 2ª tentativa, não o 401.
    expect(respostaFinal).toEqual({ ok: true });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('em 401 sem refresh token, redireciona para /login e propaga o erro', () => {
    auth.getToken.mockReturnValue('token-velho');
    auth.getRefreshToken.mockReturnValue(null);

    let erro: HttpErrorResponse | undefined;
    http.get('/api/medicos').subscribe({ error: (e) => (erro = e) });

    const req = httpMock.expectOne('/api/medicos');
    req.flush('nao autorizado', { status: 401, statusText: 'Unauthorized' });

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(erro?.status).toBe(401);
  });

  it('em 403, redireciona para /login e propaga o erro', () => {
    auth.getToken.mockReturnValue('token-abc');
    auth.getRefreshToken.mockReturnValue(null);

    let erro: HttpErrorResponse | undefined;
    http.get('/api/medicos').subscribe({ error: (e) => (erro = e) });

    const req = httpMock.expectOne('/api/medicos');
    req.flush('proibido', { status: 403, statusText: 'Forbidden' });

    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(erro?.status).toBe(403);
  });

  it('em 401, se o refresh falhar, limpa a sessão, avisa e redireciona', () => {
    auth.getToken.mockReturnValue('token-velho');
    auth.getRefreshToken.mockReturnValue('refresh-abc');
    auth.refresh.mockReturnValue(throwError(() => new Error('refresh falhou')));

    let erro: unknown;
    http.get('/api/medicos').subscribe({ error: (e) => (erro = e) });

    const req = httpMock.expectOne('/api/medicos');
    req.flush('nao autorizado', { status: 401, statusText: 'Unauthorized' });

    expect(auth.clearSession).toHaveBeenCalledTimes(1);
    expect(snackbar.show).toHaveBeenCalledWith(
      expect.stringContaining('sessão expirou'),
      'warning'
    );
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(erro).toBeDefined();
  });

  it('com requisições concorrentes em 401, chama refresh uma única vez e repete ambas', () => {
    auth.getToken.mockReturnValue('token-velho');
    auth.getRefreshToken.mockReturnValue('refresh-abc');

    // `Subject` controlável: o refresh só "responde" quando NÓS mandarmos
    // (`portaoRefresh.next(...)`), simulando uma renovação que demora.
    const portaoRefresh = new Subject<LoginResponse>();
    auth.refresh.mockReturnValue(portaoRefresh);

    let respostaA: unknown;
    let respostaB: unknown;

    // Requisição A entra, recebe 401 e dispara o refresh (que fica pendente).
    http.get('/api/a').subscribe((r) => (respostaA = r));
    httpMock
      .expectOne('/api/a')
      .flush('401', { status: 401, statusText: 'Unauthorized' });

    // Requisição B entra e recebe 401 enquanto o refresh ainda está pendente.
    http.get('/api/b').subscribe((r) => (respostaB = r));
    httpMock
      .expectOne('/api/b')
      .flush('401', { status: 401, statusText: 'Unauthorized' });

    // O ponto central deste teste: refresh foi chamado UMA só vez, mesmo com
    // duas requisições em 401 ao mesmo tempo. A segunda entrou na fila.
    expect(auth.refresh).toHaveBeenCalledTimes(1);

    // O refresh "responde": as duas requisições devem ser repetidas com o token novo.
    portaoRefresh.next(respostaRefresh);

    const reqARetry = httpMock.expectOne('/api/a');
    const reqBRetry = httpMock.expectOne('/api/b');
    expect(reqARetry.request.headers.get('Authorization')).toBe('Bearer token-novo');
    expect(reqBRetry.request.headers.get('Authorization')).toBe('Bearer token-novo');
    reqARetry.flush({ recurso: 'a' });
    reqBRetry.flush({ recurso: 'b' });

    expect(respostaA).toEqual({ recurso: 'a' });
    expect(respostaB).toEqual({ recurso: 'b' });
  });
});
