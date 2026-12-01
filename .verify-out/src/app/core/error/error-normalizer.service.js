"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorNormalizerService = void 0;
const core_1 = require("@angular/core");
const http_1 = require("@angular/common/http");
let ErrorNormalizerService = class ErrorNormalizerService {
    normalize(err) {
        if (err instanceof http_1.HttpErrorResponse) {
            const body = err.error;
            if (err.status === 0 || err.status === 408 || err.status >= 500) {
                return {
                    code: body?.code ?? 'NETWORK_TIMEOUT',
                    message: body?.message ?? 'Le service est temporairement indisponible',
                    technical: true,
                    retryable: true
                };
            }
            if (err.status === 401 || err.status === 403) {
                return {
                    code: body?.code ?? 'AUTH_ERROR',
                    message: body?.message ?? 'Session expirée, veuillez vous reconnecter',
                    technical: false,
                    retryable: false
                };
            }
            return {
                code: body?.code ?? `HTTP_${err.status}`,
                message: body?.message ?? err.message ?? 'Erreur métier',
                technical: false,
                retryable: !!body?.retryable
            };
        }
        if (err instanceof Error) {
            return { code: 'CLIENT_ERROR', message: err.message, technical: true, retryable: false };
        }
        return { code: 'UNKNOWN', message: 'Erreur inattendue', technical: true, retryable: true };
    }
};
exports.ErrorNormalizerService = ErrorNormalizerService;
exports.ErrorNormalizerService = ErrorNormalizerService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], ErrorNormalizerService);
