export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',
  gatewayBaseUrl: '/api/v1/gateway',
  identityBaseUrl: '/api/v1/identity',
  aliasBaseUrl: '/api/v1/aliases',
  contentBaseUrl: '/api/v1/content',
  diversBaseUrl: '/api/v1/divers',
  fideliteBaseUrl: '/api/v1/fidelite',
  /** issuer = URL publique du realm Keycloak de production. */
  oidc: {
    issuer: '',
    clientId: 'payment2-mobile',
    scopes: 'openid profile offline_access'
  }
};
