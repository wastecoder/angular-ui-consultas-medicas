import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';
import { UserService } from './user.service';
import {
  UsuarioCreatePayload,
  UsuarioProfile,
} from '@pages/users/user.models';
import { PageResponse } from '@shared/models/pagination.model';

// Mesmo padrão dos demais services de API. Detalhe deste módulo: o back ainda
// não filtra server-side, mas o service já envia os params de filtro mesmo
// assim — então o que testamos aqui é a montagem desses params.
describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  const usuarioUrl = `${environment.apiUrl}usuarios`;

  const paginaVazia: PageResponse<unknown> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
  };

  const perfil: UsuarioProfile = {
    id: 9,
    username: 'recepcao01',
    email: 'recepcao@clinica.com',
    funcao: 'RECEPCIONISTA',
    ativo: true,
  };

  const createPayload: UsuarioCreatePayload = {
    username: 'recepcao01',
    email: 'recepcao@clinica.com',
    senha: 'senha123',
    funcao: 'RECEPCIONISTA',
    idAssociado: null,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('listar', () => {
    it('faz GET em usuarios com pagina e tamanho', () => {
      service.listar(0, 10).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('pagina')).toBe('0');
      expect(req.request.params.get('tamanho')).toBe('10');
      req.flush(paginaVazia);
    });

    it('inclui ordenarPor e direcao quando há ordenação', () => {
      service
        .listar(0, 10, { ordenarPor: 'username', direcao: 'asc' })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.get('ordenarPor')).toBe('username');
      expect(req.request.params.get('direcao')).toBe('asc');
      req.flush(paginaVazia);
    });
  });

  describe('listarComFiltros', () => {
    it('sem filtros, envia apenas pagina e tamanho', () => {
      service.listarComFiltros(0, 10, {}).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.has('username')).toBe(false);
      expect(req.request.params.has('funcao')).toBe(false);
      expect(req.request.params.has('ativo')).toBe(false);
      req.flush(paginaVazia);
    });

    it('aplica o filtro de username com trim', () => {
      service.listarComFiltros(0, 10, { username: '  recepcao  ' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.get('username')).toBe('recepcao');
      req.flush(paginaVazia);
    });

    it('envia o filtro de funcao', () => {
      service.listarComFiltros(0, 10, { funcao: 'ADMIN' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.get('funcao')).toBe('ADMIN');
      req.flush(paginaVazia);
    });

    it('converte o filtro ativo (boolean) para string', () => {
      service.listarComFiltros(0, 10, { ativo: false }).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.get('ativo')).toBe('false');
      req.flush(paginaVazia);
    });

    it('inclui a ordenação junto com os filtros', () => {
      service
        .listarComFiltros(
          0,
          10,
          { funcao: 'MEDICO' },
          { ordenarPor: 'email', direcao: 'desc' }
        )
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.params.get('funcao')).toBe('MEDICO');
      expect(req.request.params.get('ordenarPor')).toBe('email');
      expect(req.request.params.get('direcao')).toBe('desc');
      req.flush(paginaVazia);
    });
  });

  describe('buscarPorId', () => {
    it('faz GET em usuarios/{id}', () => {
      service.buscarPorId(9).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/9`);
      expect(req.request.method).toBe('GET');
      req.flush(perfil);
    });
  });

  describe('cadastrar', () => {
    it('faz POST em usuarios com o payload no corpo', () => {
      service.cadastrar(createPayload).subscribe();

      const req = httpMock.expectOne((r) => r.url === usuarioUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(createPayload);
      req.flush(perfil);
    });
  });

  describe('atualizar', () => {
    it('faz PUT em usuarios/{id} enviando o payload com senha', () => {
      const payload = {
        username: 'recepcao01',
        email: 'novo@clinica.com',
        senha: 'novaSenha123',
      };
      service.atualizar(9, payload).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/9`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      req.flush(perfil);
    });

    it('faz PUT enviando o payload sem senha (senha é opcional na edição)', () => {
      const payload = { username: 'recepcao01', email: 'novo@clinica.com' };
      service.atualizar(9, payload).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/9`);
      expect(req.request.body).toEqual(payload);
      expect(req.request.body.senha).toBeUndefined();
      req.flush(perfil);
    });
  });

  describe('excluir', () => {
    it('faz DELETE em usuarios/{id}', () => {
      service.excluir(9).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/9`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  describe('ativar e inativar', () => {
    it('ativar faz PATCH em usuarios/ativar/{id} com corpo vazio', () => {
      service.ativar(9).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/ativar/9`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });

    it('inativar faz PATCH em usuarios/inativar/{id} com corpo vazio', () => {
      service.inativar(9).subscribe();

      const req = httpMock.expectOne(`${usuarioUrl}/inativar/9`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });
  });
});
