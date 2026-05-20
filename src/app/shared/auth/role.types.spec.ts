import { isFuncao } from './role.types';

// `isFuncao` é uma função pura (type guard): recebe uma string e diz se ela é
// uma das 4 funções válidas do sistema. Não precisa de TestBed nem de mocks.
describe('isFuncao', () => {
  it('retorna true para cada função válida', () => {
    expect(isFuncao('ADMIN')).toBe(true);
    expect(isFuncao('RECEPCIONISTA')).toBe(true);
    expect(isFuncao('MEDICO')).toBe(true);
    expect(isFuncao('PACIENTE')).toBe(true);
  });

  it('retorna false para um valor desconhecido', () => {
    expect(isFuncao('INVALIDO')).toBe(false);
  });

  it('retorna false para string vazia', () => {
    expect(isFuncao('')).toBe(false);
  });

  it('é sensível a maiúsculas/minúsculas', () => {
    expect(isFuncao('admin')).toBe(false);
  });
});
