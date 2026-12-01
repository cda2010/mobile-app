/** Porte unique du mobile. Le processus 8070 route vers les services payment-2. */
const apiOrigin = 'http://127.0.0.1:8070';

export const environment = {
  production: false,
  apiBaseUrl: `${apiOrigin}/api/v1`,
  gatewayBaseUrl: `${apiOrigin}/api/v1/gateway`,
  /** payment-identity — parties, profils d'offre */
  identityBaseUrl: `${apiOrigin}/api/v1/identity`,
  /** payment-alias — comptes (PARTY / ORG / UNITE) */
  aliasBaseUrl: `${apiOrigin}/api/v1/aliases`,
  /** payment-content — publicité / CMS léger */
  contentBaseUrl: `${apiOrigin}/api/v1/content`,
  /** payment-divers — coffre, tontine, catégories de dépense */
  diversBaseUrl: `${apiOrigin}/api/v1/divers`,
  /** payment-fidelite — programmes, paliers, parrainage */
  fideliteBaseUrl: `${apiOrigin}/api/v1/fidelite`,
  /** Keycloak (realm payment), connexion directe depuis l'écran de l'app. Émulateur Android : 10.0.2.2 au lieu de localhost. */
  oidc: {
    issuer: 'http://localhost:8180/realms/payment',
    clientId: 'payment2-mobile',
    scopes: 'openid profile offline_access'
  }
};
