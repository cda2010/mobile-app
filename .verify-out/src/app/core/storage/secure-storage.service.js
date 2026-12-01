"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecureStorageService = void 0;
const core_1 = require("@angular/core");
const preferences_1 = require("@capacitor/preferences");
const core_2 = require("@capacitor/core");
/**
 * Stockage sécurisé — jamais localStorage pour les tokens.
 * Native: Capacitor Preferences (Keychain/EncryptedSharedPreferences via plugin natif si dispo).
 * Web/dev: sessionStorage mémoire volatile.
 */
let SecureStorageService = class SecureStorageService {
    constructor() {
        this.memory = new Map();
    }
    async set(key, value) {
        if (core_2.Capacitor.isNativePlatform()) {
            await preferences_1.Preferences.set({ key, value });
            return;
        }
        this.memory.set(key, value);
        try {
            sessionStorage.setItem(`p2.sec.${key}`, value);
        }
        catch {
            /* private mode */
        }
    }
    async get(key) {
        if (core_2.Capacitor.isNativePlatform()) {
            const { value } = await preferences_1.Preferences.get({ key });
            return value;
        }
        if (this.memory.has(key)) {
            return this.memory.get(key) ?? null;
        }
        try {
            return sessionStorage.getItem(`p2.sec.${key}`);
        }
        catch {
            return null;
        }
    }
    async remove(key) {
        if (core_2.Capacitor.isNativePlatform()) {
            await preferences_1.Preferences.remove({ key });
            return;
        }
        this.memory.delete(key);
        try {
            sessionStorage.removeItem(`p2.sec.${key}`);
        }
        catch {
            /* ignore */
        }
    }
};
exports.SecureStorageService = SecureStorageService;
exports.SecureStorageService = SecureStorageService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], SecureStorageService);
