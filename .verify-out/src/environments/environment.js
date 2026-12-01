"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.environment = void 0;
exports.environment = {
    production: false,
    apiBaseUrl: 'http://127.0.0.1:8080/api/v1',
    gatewayBaseUrl: 'http://127.0.0.1:8080/api/v1/gateway',
    oidc: {
        issuer: 'http://127.0.0.1:8080/realms/payment',
        clientId: 'payment2-mobile',
        redirectUri: 'com.gateway.payment2.mobile://callback',
        scopes: 'openid profile payment'
    },
    /** Dev: login JWT payment-2 (sandbox). Fallback token if login fails. */
    useDevAuth: true,
    devAccessToken: 'dev-mobile-token',
    /** Compte local payment-2 — docs/INTEGRATION.md / Postman */
    payment2Username: 'admin',
    payment2Password: 'Admin@123'
};
