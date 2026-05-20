import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';
import { DoctorService } from './doctor.service';
import { DoctorPayload, DoctorProfile } from '@pages/doctors/doctor.models';
import { PageResponse } from '@shared/models/pagination.model';

// Mesmo padrão do auth.service.spec.ts: service real + HttpTestingController.
// O foco aqui é a montagem dos parâmetros de paginação/filtro e dos endpoints.
// Detalhe: o HttpParams guarda tudo como string — `params.get('pagina')`
// devolve '0' (não 0) e booleans viram 'true'/'false'.
describe('DoctorService', () => {
  let service: DoctorService;
  let httpMock: HttpTestingController;

  const medicoUrl = `${environment.apiUrl}medicos`;

  const paginaVazia: PageResponse<unknown> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
  };

  const perfil: DoctorProfile = {
    id: 7,
    nome: 'Dra. Ana',
    crmSigla: 'SP',
    crmDigitos: '123456',
    especialidade: 'CARDIOLOGIA',
    email: 'ana@clinica.com',
    telefone: '11999999999',
    ativo: true,
  };

  const payload: DoctorPayload = {
    nome: 'Dra. Ana',
    crmSigla: 'SP',
    crmDigitos: '123456',
    especialidade: 'CARDIOLOGIA',
    email: 'ana@clinica.com',
    telefone: '11999999999',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DoctorService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('listar', () => {
    it('faz GET em medicos com pagina e tamanho', () => {
      service.listar(0, 10).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('pagina')).toBe('0');
      expect(req.request.params.get('tamanho')).toBe('10');
      req.flush(paginaVazia);
    });

    it('inclui ordenarPor e direcao quando há ordenação', () => {
      service.listar(1, 20, { ordenarPor: 'nome', direcao: 'asc' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('ordenarPor')).toBe('nome');
      expect(req.request.params.get('direcao')).toBe('asc');
      req.flush(paginaVazia);
    });
  });

  describe('listarComFiltros', () => {
    it('sem filtros, envia apenas pagina e tamanho', () => {
      service.listarComFiltros(0, 10, {}).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.has('nome')).toBe(false);
      expect(req.request.params.has('crmSigla')).toBe(false);
      expect(req.request.params.has('ativo')).toBe(false);
      req.flush(paginaVazia);
    });

    it('aplica o filtro de nome removendo espaços nas pontas (trim)', () => {
      service.listarComFiltros(0, 10, { nome: '  Ana  ' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('nome')).toBe('Ana');
      req.flush(paginaVazia);
    });

    it('envia crmSigla sozinho quando não há dígitos', () => {
      service.listarComFiltros(0, 10, { crmSigla: 'SP' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('crmSigla')).toBe('SP');
      expect(req.request.params.has('crmDigitos')).toBe(false);
      req.flush(paginaVazia);
    });

    it('envia crmSigla e crmDigitos juntos (dígitos com trim)', () => {
      service
        .listarComFiltros(0, 10, { crmSigla: 'SP', crmDigitos: ' 123 ' })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('crmSigla')).toBe('SP');
      expect(req.request.params.get('crmDigitos')).toBe('123');
      req.flush(paginaVazia);
    });

    it('ignora crmDigitos quando crmSigla não foi informado', () => {
      service.listarComFiltros(0, 10, { crmDigitos: '123456' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.has('crmDigitos')).toBe(false);
      req.flush(paginaVazia);
    });

    it('envia o filtro de especialidade', () => {
      service
        .listarComFiltros(0, 10, { especialidade: 'CARDIOLOGIA' })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('especialidade')).toBe('CARDIOLOGIA');
      req.flush(paginaVazia);
    });

    it('converte o filtro ativo (boolean) para string', () => {
      service.listarComFiltros(0, 10, { ativo: false }).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('ativo')).toBe('false');
      req.flush(paginaVazia);
    });

    it('inclui a ordenação junto com os filtros', () => {
      service
        .listarComFiltros(
          0,
          10,
          { nome: 'Ana' },
          { ordenarPor: 'nome', direcao: 'desc' }
        )
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.params.get('nome')).toBe('Ana');
      expect(req.request.params.get('ordenarPor')).toBe('nome');
      expect(req.request.params.get('direcao')).toBe('desc');
      req.flush(paginaVazia);
    });
  });

  describe('buscarPorId', () => {
    it('faz GET em medicos/{id}', () => {
      service.buscarPorId(7).subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/7`);
      expect(req.request.method).toBe('GET');
      req.flush(perfil);
    });
  });

  describe('meuPerfil', () => {
    it('faz GET em medicos/meu-perfil', () => {
      service.meuPerfil().subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/meu-perfil`);
      expect(req.request.method).toBe('GET');
      req.flush(perfil);
    });
  });

  describe('cadastrar', () => {
    it('faz POST em medicos com o payload no corpo', () => {
      service.cadastrar(payload).subscribe();

      const req = httpMock.expectOne((r) => r.url === medicoUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush(perfil);
    });
  });

  describe('atualizar', () => {
    it('faz PUT em medicos/{id} com o payload no corpo', () => {
      service.atualizar(7, payload).subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/7`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      req.flush(perfil);
    });
  });

  describe('excluir', () => {
    it('faz DELETE em medicos/{id}', () => {
      service.excluir(7).subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/7`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  describe('ativar e inativar', () => {
    it('ativar faz PATCH em medicos/ativar/{id} com corpo vazio', () => {
      service.ativar(7).subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/ativar/7`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });

    it('inativar faz PATCH em medicos/inativar/{id} com corpo vazio', () => {
      service.inativar(7).subscribe();

      const req = httpMock.expectOne(`${medicoUrl}/inativar/7`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });
  });
});
