// Configuração do Jest para este projeto Angular 19.
// O builder `@angular-builders/jest` lê este arquivo e o mescla com a config
// padrão dele — que já define o preset `jest-preset-angular`, inicializa o
// ambiente de testes do Angular e mocka imports de imagem. Aqui só
// acrescentamos o que falta: os path aliases do tsconfig.json.
module.exports = {
  // Espelha os path aliases do tsconfig.json para o Jest resolver os imports.
  moduleNameMapper: {
    '^@pages/(.*)$': '<rootDir>/src/app/pages/$1',
    '^@shared/(.*)$': '<rootDir>/src/app/shared/$1',
    '^@services/(.*)$': '<rootDir>/src/app/services/$1',
    '^@guards/(.*)$': '<rootDir>/src/app/guards/$1',
    '^@env/(.*)$': '<rootDir>/src/environments/$1',
  },
};
