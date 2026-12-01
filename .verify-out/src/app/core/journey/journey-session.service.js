"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.JourneySessionService = void 0;
const core_1 = require("@angular/core");
let JourneySessionService = class JourneySessionService {
    constructor() {
        this.journey = (0, core_1.signal)(null);
        this.stepIndex = (0, core_1.signal)(0);
        this.answers = (0, core_1.signal)({});
        this.paymentOrder = (0, core_1.signal)(null);
        this.attemptId = (0, core_1.signal)(null);
        /** Écran Product Gateway courant (FORM / message…). */
        this.gatewayScreen = (0, core_1.signal)(null);
        this.currentStep = (0, core_1.computed)(() => {
            const j = this.journey();
            if (!j)
                return null;
            return j.steps[this.stepIndex()] ?? null;
        });
        this.progress = (0, core_1.computed)(() => {
            const j = this.journey();
            if (!j?.steps.length)
                return 0;
            return (this.stepIndex() + 1) / j.steps.length;
        });
    }
    start(journey, attemptId) {
        this.journey.set(this.withGatewayFormStep(journey));
        this.stepIndex.set(0);
        this.answers.set({});
        this.paymentOrder.set(null);
        this.attemptId.set(attemptId);
        this.gatewayScreen.set(null);
    }
    patchAnswers(partial) {
        this.answers.update((a) => ({ ...a, ...partial }));
    }
    next() {
        const j = this.journey();
        if (!j)
            return false;
        if (this.stepIndex() >= j.steps.length - 1)
            return false;
        this.stepIndex.update((i) => i + 1);
        return true;
    }
    back() {
        if (this.stepIndex() <= 0)
            return false;
        this.stepIndex.update((i) => i - 1);
        return true;
    }
    reset() {
        this.journey.set(null);
        this.stepIndex.set(0);
        this.answers.set({});
        this.paymentOrder.set(null);
        this.attemptId.set(null);
        this.gatewayScreen.set(null);
    }
    /** Saute à la première étape du type donné (PIN, RESULT, GATEWAY_FORM…). */
    goToType(type) {
        const j = this.journey();
        if (!j)
            return false;
        const idx = j.steps.findIndex((s) => String(s.type).toUpperCase() === type.toUpperCase());
        if (idx < 0)
            return false;
        this.stepIndex.set(idx);
        return true;
    }
    setGatewayScreen(screen) {
        this.gatewayScreen.set(screen);
    }
    /** Garantit une étape GATEWAY_FORM après BILL_FORM pour le drive API. */
    withGatewayFormStep(journey) {
        if (journey.steps.some((s) => String(s.type).toUpperCase() === 'GATEWAY_FORM')) {
            return journey;
        }
        const steps = [...journey.steps];
        const billIdx = steps.findIndex((s) => String(s.type).toUpperCase() === 'BILL_FORM');
        const insertAt = billIdx >= 0 ? billIdx + 1 : Math.min(1, steps.length);
        steps.splice(insertAt, 0, {
            code: 'GATEWAY',
            type: 'GATEWAY_FORM',
            title: 'Saisie'
        });
        return { ...journey, steps };
    }
};
exports.JourneySessionService = JourneySessionService;
exports.JourneySessionService = JourneySessionService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], JourneySessionService);
