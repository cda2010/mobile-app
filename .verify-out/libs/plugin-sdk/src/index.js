"use strict";
/** @coris/plugin-sdk — contrat plugins mobile (CDC). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.APP_EVENTS = void 0;
exports.APP_EVENTS = {
    USER_LOGGED_IN: 'USER_LOGGED_IN',
    USER_LOGGED_OUT: 'USER_LOGGED_OUT',
    PLUGIN_LOADED: 'PLUGIN_LOADED',
    PAYMENT_CREATED: 'PAYMENT_CREATED',
    PAYMENT_COMPLETED: 'PAYMENT_COMPLETED',
    PAYMENT_FAILED: 'PAYMENT_FAILED',
    PAYMENT_PENDING: 'PAYMENT_PENDING',
    NOTIFICATION_RECEIVED: 'NOTIFICATION_RECEIVED',
    SESSION_EXPIRED: 'SESSION_EXPIRED',
    /** Tool checkout — paiement validé (PIN OK + commit). */
    CHECKOUT_SUCCEEDED: 'CHECKOUT_SUCCEEDED',
    CHECKOUT_CANCELLED: 'CHECKOUT_CANCELLED'
};
