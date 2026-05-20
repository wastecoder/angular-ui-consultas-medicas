import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '@env/environment';
import { AppointmentService } from './appointment.service';
import {
  ConsultaCadastroPayload,
  ConsultaProfile,
} from '@pages/appointments/appointment.models';
import { PageResponse } from '@shared/models/pagination.model';

describe('AppointmentService', () => {
  let service: AppointmentService;
  let httpMock: HttpTestingController;

  const consultaUrl = `${environment.apiUrl}consultas`;

  const paginaVazia: PageResponse<unknown> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    size: 10,
    number: 0,
  };

  // Uma consulta completa, usada como `base` em alterarStatus e resposta dos GETs.
  const consulta: ConsultaProfile = {
    id: 5,
    dataAtendimento: '2026-05-20',
    horarioAtendimento: '10:00',
    duracaoEmMinutos: 30,
    preco: 150,
    motivo: 'Consulta de rotina',
    status: 'AGENDADA',
    medico: { id: 1, nome: 'Dra. Ana' },
    paciente: { id: 2, nome: 'João Silva' },
  };

  const cadastroPayload: ConsultaCadastroPayload = {
    dataAtendimento: '2026-05-20',
    horarioAtendimento: '10:00',
    duracaoEmMinutos: 30,
    preco: 150,
    motivo: 'Consulta de rotina',
    medicoId: 1,
    pacienteId: 2,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AppointmentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('listar', () => {
    it('faz GET em consultas com pagina e tamanho', () => {
      service.listar(0, 10).subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('pagina')).toBe('0');
      expect(req.request.params.get('tamanho')).toBe('10');
      req.flush(paginaVazia);
    });

    it('inclui ordenarPor e direcao quando há ordenação', () => {
      service
        .listar(0, 10, { ordenarPor: 'dataAtendimento', direcao: 'asc' })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.params.get('ordenarPor')).toBe('dataAtendimento');
      expect(req.request.params.get('direcao')).toBe('asc');
      req.flush(paginaVazia);
    });
  });

  describe('listarComFiltros', () => {
    it('sem filtros, envia apenas pagina e tamanho', () => {
      service.listarComFiltros(0, 10, {}).subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.params.has('dataAtendimento')).toBe(false);
      expect(req.request.params.has('status')).toBe(false);
      req.flush(paginaVazia);
    });

    it('envia todos os filtros informados (data, médico, paciente, status)', () => {
      service
        .listarComFiltros(0, 10, {
          dataAtendimento: '2026-05-20',
          medicoId: 1,
          pacienteId: 2,
          status: 'AGENDADA',
        })
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.params.get('dataAtendimento')).toBe('2026-05-20');
      expect(req.request.params.get('medicoId')).toBe('1');
      expect(req.request.params.get('pacienteId')).toBe('2');
      expect(req.request.params.get('status')).toBe('AGENDADA');
      req.flush(paginaVazia);
    });

    it('inclui a ordenação junto com os filtros', () => {
      service
        .listarComFiltros(
          0,
          10,
          { status: 'AGENDADA' },
          { ordenarPor: 'preco', direcao: 'desc' }
        )
        .subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.params.get('status')).toBe('AGENDADA');
      expect(req.request.params.get('ordenarPor')).toBe('preco');
      expect(req.request.params.get('direcao')).toBe('desc');
      req.flush(paginaVazia);
    });
  });

  describe('buscarPorId', () => {
    it('faz GET em consultas/{id}', () => {
      service.buscarPorId(5).subscribe();

      const req = httpMock.expectOne(`${consultaUrl}/5`);
      expect(req.request.method).toBe('GET');
      req.flush(consulta);
    });
  });

  describe('cadastrar', () => {
    it('faz POST em consultas com o payload no corpo', () => {
      service.cadastrar(cadastroPayload).subscribe();

      const req = httpMock.expectOne((r) => r.url === consultaUrl);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(cadastroPayload);
      req.flush(consulta);
    });
  });

  describe('atualizar', () => {
    it('faz PUT em consultas/{id} com o payload no corpo', () => {
      const payload = { ...cadastroPayload, status: 'AGENDADA' as const };
      service.atualizar(5, payload).subscribe();

      const req = httpMock.expectOne(`${consultaUrl}/5`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      req.flush(consulta);
    });
  });

  describe('excluir', () => {
    it('faz DELETE em consultas/{id}', () => {
      service.excluir(5).subscribe();

      const req = httpMock.expectOne(`${consultaUrl}/5`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null);
    });
  });

  describe('realizar', () => {
    it('faz PATCH em consultas/{id}/realizar com corpo vazio', () => {
      service.realizar(5).subscribe();

      const req = httpMock.expectOne(`${consultaUrl}/5/realizar`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual({});
      req.flush(consulta);
    });
  });

  describe('alterarStatus', () => {
    it('faz PUT remontando o payload a partir da consulta base + novo status', () => {
      service.alterarStatus(5, 'CANCELADA', consulta).subscribe();

      const req = httpMock.expectOne(`${consultaUrl}/5`);
      expect(req.request.method).toBe('PUT');
      // O payload achata medico.id/paciente.id em medicoId/pacienteId
      // e troca o status — o resto vem da consulta base.
      expect(req.request.body).toEqual({
        dataAtendimento: '2026-05-20',
        horarioAtendimento: '10:00',
        duracaoEmMinutos: 30,
        preco: 150,
        motivo: 'Consulta de rotina',
        medicoId: 1,
        pacienteId: 2,
        status: 'CANCELADA',
      });
      req.flush(consulta);
    });
  });
});
