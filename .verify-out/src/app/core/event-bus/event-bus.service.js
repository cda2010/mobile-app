"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventBusService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
let EventBusService = class EventBusService {
    constructor() {
        this.bus = new rxjs_1.Subject();
    }
    publish(event) {
        this.bus.next({ ...event, at: event.at ?? new Date().toISOString() });
    }
    events$() {
        return this.bus.asObservable();
    }
    ofType(type) {
        return this.bus.asObservable().pipe((0, rxjs_1.filter)((e) => e.type === type), (0, rxjs_1.map)((e) => e));
    }
};
exports.EventBusService = EventBusService;
exports.EventBusService = EventBusService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], EventBusService);
