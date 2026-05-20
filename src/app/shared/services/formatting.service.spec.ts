import { TestBed } from '@angular/core/testing';
import { FormattingService } from './formatting.service';

// O FormattingService só tem funções puras (mesma entrada → mesma saída, sem
// efeitos colaterais). É o tipo de teste mais simples que existe: nada de
// mocks, HTTP ou storage — só chamar o método e conferir o retorno.
describe('FormattingService', () => {
  let service: FormattingService;

  beforeEach(() => {
    // O service não tem dependências, então o TestBed só precisa instanciá-lo.
    service = TestBed.inject(FormattingService);
  });

  describe('formatCrm', () => {
    it('monta o CRM no formato "CRM/<sigla> <dígitos>"', () => {
      expect(service.formatCrm({ crmSigla: 'SP', crmDigitos: '123456' })).toBe(
        'CRM/SP 123456'
      );
    });
  });

  describe('formatTelephone', () => {
    it('retorna string vazia quando o telefone é vazio', () => {
      expect(service.formatTelephone('')).toBe('');
    });

    it('formata um celular de 11 dígitos como (XX) XXXXX-XXXX', () => {
      expect(service.formatTelephone('11987654321')).toBe('(11) 98765-4321');
    });

    it('formata um fixo de 10 dígitos como (XX) XXXX-XXXX', () => {
      expect(service.formatTelephone('1133334444')).toBe('(11) 3333-4444');
    });

    it('remove caracteres não numéricos antes de formatar', () => {
      expect(service.formatTelephone('(11) 98765-4321')).toBe('(11) 98765-4321');
    });

    it('devolve a entrada original quando não tem 10 nem 11 dígitos', () => {
      expect(service.formatTelephone('12345')).toBe('12345');
    });
  });

  describe('formatCpf', () => {
    it('retorna string vazia quando o CPF é vazio', () => {
      expect(service.formatCpf('')).toBe('');
    });

    it('formata um CPF de 11 dígitos como XXX.XXX.XXX-XX', () => {
      expect(service.formatCpf('12345678900')).toBe('123.456.789-00');
    });

    it('remove caracteres não numéricos antes de formatar', () => {
      expect(service.formatCpf('123.456.789-00')).toBe('123.456.789-00');
    });

    it('devolve a entrada original quando não tem 11 dígitos', () => {
      expect(service.formatCpf('123456')).toBe('123456');
    });
  });
});
