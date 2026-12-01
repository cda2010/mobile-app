"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FlowRegistryService = void 0;
const core_1 = require("@angular/core");
const FALLBACK_LIMIT = { used: 0, max: 1, verb: 'utilisés' };
let FlowRegistryService = class FlowRegistryService {
    constructor() {
        this.map = new Map();
    }
    register(entry) {
        this.map.set(entry.id, entry);
    }
    registerAll(entries) {
        for (const e of entries)
            this.register(e);
    }
    has(id) {
        return this.map.has(id);
    }
    get(id) {
        return this.map.get(id);
    }
    /** Résout un id connu, sinon fallback `send` puis premier enregistré. */
    resolve(id) {
        if (id && this.map.has(id))
            return this.map.get(id);
        if (this.map.has('send'))
            return this.map.get('send');
        const first = this.map.values().next().value;
        if (first)
            return first;
        throw new Error('FlowRegistry: aucun flow enregistré');
    }
    getFlow(id) {
        return this.resolve(id).flow;
    }
    getLimit(id) {
        return this.resolve(id).limit ?? FALLBACK_LIMIT;
    }
    ids() {
        return [...this.map.keys()];
    }
};
exports.FlowRegistryService = FlowRegistryService;
exports.FlowRegistryService = FlowRegistryService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], FlowRegistryService);
