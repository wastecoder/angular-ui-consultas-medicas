// Placeholder: troque pela URL real do back-end Spring antes de publicar.
// Passo-a-passo e detalhes de deploy estao em doc/DEPLOY.md.
const apiHost = 'https://api.SEU-DOMINIO.com';
const apiPort = '';

export const environment = {
  production: true,
  apiHost,
  apiPort,
  apiUrl: apiPort ? `${apiHost}:${apiPort}/` : `${apiHost}/`,
  tokenKey: 'jwt_token'
};
