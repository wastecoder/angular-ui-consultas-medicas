import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';
import { PatientService } from './patient.service';
import { PacientePayload, PacienteProfile } from '@pages/patients/patient.models';
import { PageResponse } from '@shared/models/pagination.model';

// Espelha o doctor.service.spec.ts — a prioridade de filtros do back para
// pacientes é: nome > cpf > sexo > ativo.
describe('PatientService', () => {
  let service: PatientService;
  let httpMock: HttpTestingController;

  const pacienteUrl = `${environment.apiUrl}pacientes`;

  const paginaVazia: PageResponse<unknown> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
  };

  const perfil: PacienteProfile = {
    id: 3,
    nome: 'João Silva',
    cpf: '12345678900',
    sexo: 'MASCULINO',
    dataNascimento: '1990-01-01',
    email: 'joao@email.com',
    telefone: '11988887777',
    ativo: true,
  };

  const payload: PacientePayload = {
    nome: 'João Silva',
    cpf: '12345678900',
    sexo: 'MASCULINO',
    dataNascimento: '1990-01-01',
    email: 'joao@email.com',
    telefone: '11988887777',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PatientService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('listar', () => {
    it('faz GET em pacientes com pagina e tamanho', () => {
      service.listar(0, 10).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('pagina')).toBe('0');
      expect(req.request.params.get('tamanho')).toBe('10');
      req.flush(paginaVazia);
    });

    it('inclui ordenarPor e direcao quando há ordenação', () => {
      service.listar(2, 5, { ordenarPor: 'cpf', direcao: 'desc' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.get('ordenarPor')).toBe('cpf');
      expect(req.request.params.get('direcao')).toBe('desc');
      req.flush(paginaVazia);
    });
  });

  describe('listarComFiltros', () => {
    it('sem filtros, envia apenas pagina e tamanho', () => {
      service.listarComFiltros(0, 10, {}).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.has('nome')).toBe(false);
      expect(req.request.params.has('cpf')).toBe(false);
      req.flush(paginaVazia);
    });

    it('aplica os filtros de nome e cpf com trim', () => {
      service
        .listarComFiltros(0, 10, { nome: '  João  ', cpf: ' 123 ' })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.get('nome')).toBe('João');
      expect(req.request.params.get('cpf')).toBe('123');
      req.flush(paginaVazia);
    });

    it('envia o filtro de sexo', () => {
      service.listarComFiltros(0, 10, { sexo: 'FEMININO' }).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.get('sexo')).toBe('FEMININO');
      req.flush(paginaVazia);
    });

    it('converte o filtro ativo (boolean) para string', () => {
      service.listarComFiltros(0, 10, { ativo: true }).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.get('ativo')).toBe('true');
      req.flush(paginaVazia);
    });

    it('inclui a ordenação junto com os filtros', () => {
      service
        .listarComFiltros(
          0,
          10,
          { nome: 'João' },
          { ordenarPor: 'nome', direcao: 'desc' }
        )
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.params.get('nome')).toBe('João');
      expect(req.request.params.get('ordenarPor')).toBe('nome');
      expect(req.request.params.get('direcao')).toBe('desc');
      req.flush(paginaVazia);
    });
  });

  describe('buscarPorId', () => {
    it('faz GET em pacientes/{id}', () => {
      service.buscarPorId(3).subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/3`);
      expect(req.request.method).toBe('GET');
      req.flush(perfil);
    });
  });

  describe('meuPerfil', () => {
    it('faz GET em pacientes/meu-perfil', () => {
      service.meuPerfil().subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/meu-perfil`);
      expect(req.request.method).toBe('GET');
      req.flush(perfil);
    });
  });

  describe('cadastrar', () => {
    it('faz POST em pacientes com o payload no corpo', () => {
      service.cadastrar(payload).subscribe();

      const req = httpMock.expectOne((r) => r.url === pacienteUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      req.flush(perfil);
    });
  });

  describe('atualizar', () => {
    it('faz PUT em pacientes/{id} com o payload no corpo', () => {
      service.atualizar(3, payload).subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/3`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      req.flush(perfil);
    });
  });

  describe('excluir', () => {
    it('faz DELETE em pacientes/{id}', () => {
      service.excluir(3).subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/3`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  describe('ativar e inativar', () => {
    it('ativar faz PATCH em pacientes/ativar/{id} com corpo vazio', () => {
      service.ativar(3).subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/ativar/3`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });

    it('inativar faz PATCH em pacientes/inativar/{id} com corpo vazio', () => {
      service.inativar(3).subscribe();

      const req = httpMock.expectOne(`${pacienteUrl}/inativar/3`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(null);
    });
  });
});
