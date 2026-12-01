"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TranslatePipe = void 0;
const core_1 = require("@angular/core");
const i18n_service_1 = require("./i18n.service");
/** Impur : se met à jour quand `I18nService.locale` change. */
let TranslatePipe = class TranslatePipe {
    constructor() {
        this.i18n = (0, core_1.inject)(i18n_service_1.I18nService);
    }
    transform(key, params) {
        this.i18n.locale();
        if (key === null || key === undefined)
            return '';
        return this.i18n.t(key, params);
    }
};
exports.TranslatePipe = TranslatePipe;
exports.TranslatePipe = TranslatePipe = __decorate([
    (0, core_1.Pipe)({ name: 't', standalone: true, pure: false })
], TranslatePipe);
