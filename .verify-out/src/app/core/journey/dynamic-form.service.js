"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicFormService = void 0;
const core_1 = require("@angular/core");
const forms_1 = require("@angular/forms");
let DynamicFormService = class DynamicFormService {
    constructor(fb) {
        this.fb = fb;
    }
    build(fields) {
        const controls = {};
        for (const field of fields) {
            const initial = field.type === 'CHECKBOX' ? false : null;
            controls[field.code] = [initial, this.validatorsFor(field)];
        }
        return this.fb.group(controls);
    }
    validatorsFor(field) {
        const list = [];
        if (field.required) {
            if (field.type === 'CHECKBOX') {
                list.push(forms_1.Validators.requiredTrue);
            }
            else {
                list.push(forms_1.Validators.required);
            }
        }
        switch (field.type) {
            case 'EMAIL':
                list.push(forms_1.Validators.email);
                break;
            case 'PHONE':
                list.push(forms_1.Validators.pattern(/^\+?[0-9]{8,15}$/));
                break;
            case 'MONEY':
            case 'NUMBER':
                list.push(forms_1.Validators.min(field.min ?? 0.01));
                if (field.max != null) {
                    list.push(forms_1.Validators.max(field.max));
                }
                break;
            default:
                break;
        }
        if (field.pattern) {
            list.push(forms_1.Validators.pattern(field.pattern));
        }
        return list;
    }
    moneyPositive(control) {
        const v = Number(control.value);
        return !Number.isFinite(v) || v <= 0 ? { moneyPositive: true } : null;
    }
};
exports.DynamicFormService = DynamicFormService;
exports.DynamicFormService = DynamicFormService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], DynamicFormService);
