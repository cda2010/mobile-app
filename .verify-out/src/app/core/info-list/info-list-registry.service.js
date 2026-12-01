"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InfoListRegistryService = void 0;
const core_1 = require("@angular/core");
let InfoListRegistryService = class InfoListRegistryService {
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
    ids() {
        return [...this.map.keys()];
    }
};
exports.InfoListRegistryService = InfoListRegistryService;
exports.InfoListRegistryService = InfoListRegistryService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], InfoListRegistryService);
