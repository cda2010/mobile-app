"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GatewayScreenDriverService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
const payment2_api_client_1 = require("../api/payment2-api.client");
const event_bus_service_1 = require("../event-bus/event-bus.service");
const plugin_types_1 = require("../plugin/plugin.types");
const gateway_models_1 = require("../../shared/models/gateway.models");
const gateway_form_mapper_1 = require("../../shared/models/gateway-form.mapper");
const payment_models_1 = require("../../shared/models/payment.models");
const journey_session_service_1 = require("./journey-session.service");
/** Garde-fou : un parcours qui reboucle (WAIT → poll → WAIT…) finit par s'arrêter. */
const MAX_DEPTH = 12;
const POLL_RETRY_MS = 3000;
/**
 * Pilote les `IntegrationScreen` de `/api/v1/gateway` sur la session parcours.
 *
 * Le gateway décrit lui-même l'écran suivant (FORM, ENTER_OTP, WAIT, SUCCESS…) :
 * ce service traduit ce contrat en étapes `JourneySessionService`, que
 * `p2-journey-renderer` affiche. Il est donc indépendant du produit, ce qui
 * permet de reprendre une opération à partir de son seul `paymentId`.
 */
let GatewayScreenDriverService = class GatewayScreenDriverService {
    constructor() {
        this.api = (0, core_1.inject)(payment2_api_client_1.Payment2ApiClient);
        this.events = (0, core_1.inject)(event_bus_service_1.EventBusService);
        this.session = (0, core_1.inject)(journey_session_service_1.JourneySessionService);
        this.pollTimer = null;
    }
    /** Charge l'écran courant d'un paiement et le joue — reprise d'une opération. */
    async resume(paymentId, opts = {}) {
        const screen = await (0, rxjs_1.firstValueFrom)(this.api.getGatewayPayment(paymentId));
        await this.drive(screen, opts);
    }
    /** Soumet une action (`SUBMIT_FORM`, `SUBMIT_OTP`…) puis joue l'écran renvoyé. */
    async submit(paymentId, action, data = {}, opts = {}) {
        await this.advance(paymentId, action, data, opts, 0);
    }
    /** Route un écran vers l'étape de parcours qui sait l'afficher. */
    async drive(screen, opts = {}, depth = 0) {
        if (depth > MAX_DEPTH) {
            opts.onTooDeep?.();
            return;
        }
        const paymentId = (0, gateway_models_1.screenPaymentId)(screen) || this.session.paymentOrder()?.paymentOrderId;
        if (paymentId) {
            this.session.paymentOrder.set(this.toOrder(screen, paymentId));
            if (depth === 0 && opts.announceCreation) {
                this.events.publish({
                    type: plugin_types_1.APP_EVENTS.PAYMENT_CREATED,
                    payload: { paymentOrderId: paymentId }
                });
            }
        }
        // `data` décrit le paiement (montant, devise, référence) quel que soit le type
        // d'écran : sans lui, une reprise arrivant droit sur la saisie du code
        // afficherait un récapitulatif à 0.
        if (screen.data && typeof screen.data === 'object') {
            this.session.patchAnswers(withoutPendingAmount(screen.data));
        }
        const type = String(screen.type || '').toUpperCase();
        if (type === 'ENTER_OTP') {
            this.session.setGatewayScreen(screen);
            this.session.goToType('PIN');
            opts.onOtpPrompt?.();
            return;
        }
        if (type === 'SUCCESS' || type === 'FAILURE') {
            this.stopPolling();
            const order = this.toOrder(screen, paymentId || 'UNKNOWN');
            this.session.paymentOrder.set(order);
            this.session.setGatewayScreen(null);
            this.events.publish({
                type: outcomeEvent(order.status),
                payload: { paymentOrderId: order.paymentOrderId }
            });
            this.session.goToType('RESULT');
            return;
        }
        if (type === 'FORM' || type === 'DISPLAY_MESSAGE') {
            // Valeurs masquées du schéma : non saisissables, mais exigées au submit.
            const hidden = (0, gateway_form_mapper_1.hiddenDefaultsFromIntegrationScreen)(screen);
            if (Object.keys(hidden).length) {
                this.session.patchAnswers(hidden);
            }
            const enriched = opts.enrich ? opts.enrich(screen) : screen;
            // Étape de passage : le backend n'attend plus rien (montant déjà fourni à
            // la création, par exemple). L'afficher n'offrirait qu'un bouton à pousser.
            if (paymentId && isPassThroughForm(enriched)) {
                await this.advance(paymentId, 'SUBMIT_FORM', {}, opts, depth + 1);
                return;
            }
            this.session.setGatewayScreen(enriched);
            this.session.goToType('GATEWAY_FORM');
            return;
        }
        if (type === 'WAIT' || type === 'REDIRECT') {
            this.stopPolling();
            this.session.setGatewayScreen(screen);
            if (type === 'REDIRECT' && screen.url) {
                try {
                    window.open(screen.url, '_blank', 'noopener,noreferrer');
                }
                catch {
                    /* popup bloquée — le polling prend le relais */
                }
            }
            this.session.goToType('RESULT');
            if (paymentId) {
                const delaySec = Math.max(1, Number(screen.pollAfterSeconds ?? 2));
                this.pollTimer = setTimeout(() => {
                    void this.poll(paymentId, depth, opts);
                }, delaySec * 1000);
            }
            return;
        }
        // Écran inconnu mais paiement identifié → demander le code.
        if (paymentId) {
            this.session.setGatewayScreen(screen);
            this.session.goToType('PIN');
            opts.onOtpPrompt?.();
        }
    }
    stopPolling() {
        if (this.pollTimer) {
            clearTimeout(this.pollTimer);
            this.pollTimer = null;
        }
    }
    async advance(paymentId, action, data, opts, depth) {
        const screen = await (0, rxjs_1.firstValueFrom)(this.api.submitGatewayAction(paymentId, action, data));
        await this.drive(screen, opts, depth);
    }
    async poll(paymentId, depth, opts) {
        try {
            const screen = await (0, rxjs_1.firstValueFrom)(this.api.getGatewayPayment(paymentId));
            await this.drive(screen, opts, depth + 1);
        }
        catch {
            this.pollTimer = setTimeout(() => {
                void this.poll(paymentId, depth + 1, opts);
            }, POLL_RETRY_MS);
        }
    }
    toOrder(screen, paymentId) {
        const type = String(screen.type || '').toUpperCase();
        let status = 'VALIDATING';
        if (type === 'SUCCESS')
            status = 'SUCCESS';
        else if (type === 'FAILURE')
            status = 'FAILED';
        else if (type === 'ENTER_OTP')
            status = 'PENDING_AUTHENTICATION';
        else if (type === 'WAIT' || type === 'REDIRECT')
            status = 'PROCESSING';
        const answers = this.session.answers();
        const amountNum = Number(screen.data?.['amount'] ?? answers['amount']);
        return {
            paymentOrderId: paymentId,
            productCode: text(screen.meta?.['catalogServiceCode']) || text(answers['productCode']),
            journeyCode: text(screen.meta?.['journeyCode']) || text(answers['productJourneyCode']),
            status,
            amount: Number.isFinite(amountNum)
                ? { value: amountNum, currency: text(screen.data?.['currency']) || 'XOF' }
                : undefined,
            createdAt: new Date().toISOString(),
            message: screen.message || undefined
        };
    }
};
exports.GatewayScreenDriverService = GatewayScreenDriverService;
exports.GatewayScreenDriverService = GatewayScreenDriverService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], GatewayScreenDriverService);
/**
 * Un montant que le parcours n'a pas encore collecté vaut zéro côté backend.
 * Le recopier pré-remplirait le champ de l'étape montant avec « 0 ».
 */
function withoutPendingAmount(data) {
    if (!('amount' in data) || Number(data['amount']) > 0) {
        return data;
    }
    const { amount, ...rest } = data;
    return rest;
}
/** Un FORM sans champ, sans message ni récapitulatif n'a rien à faire afficher. */
function isPassThroughForm(screen) {
    return ((0, gateway_form_mapper_1.fieldsFromIntegrationScreen)(screen).length === 0 &&
        !String(screen.message || '').trim() &&
        !(0, gateway_form_mapper_1.displayHtmlFromIntegrationScreen)(screen).trim());
}
function outcomeEvent(status) {
    if (status === 'SUCCESS')
        return plugin_types_1.APP_EVENTS.PAYMENT_COMPLETED;
    if ((0, payment_models_1.isAmbiguousStatus)(status))
        return plugin_types_1.APP_EVENTS.PAYMENT_PENDING;
    return plugin_types_1.APP_EVENTS.PAYMENT_FAILED;
}
function text(value) {
    return typeof value === 'string' && value.trim() ? value : undefined;
}
