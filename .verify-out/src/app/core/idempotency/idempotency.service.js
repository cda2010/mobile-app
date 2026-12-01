"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IdempotencyService = void 0;
const core_1 = require("@angular/core");
/** Une seule clé par tentative financière — les retries réseau réutilisent la même. */
let IdempotencyService = class IdempotencyService {
    constructor() {
        this.keys = new Map();
    }
    /** Retourne la clé existante pour `attemptId`, ou en crée une. */
    keyFor(attemptId) {
        const existing = this.keys.get(attemptId);
        if (existing) {
            return existing;
        }
        const key = crypto.randomUUID();
        this.keys.set(attemptId, key);
        return key;
    }
    clear(attemptId) {
        this.keys.delete(attemptId);
    }
    newAttempt() {
        const attemptId = crypto.randomUUID();
        return { attemptId, idempotencyKey: this.keyFor(attemptId) };
    }
};
exports.IdempotencyService = IdempotencyService;
exports.IdempotencyService = IdempotencyService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], IdempotencyService);
