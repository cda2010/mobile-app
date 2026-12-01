"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.P2LoaderComponent = void 0;
const core_1 = require("@angular/core");
const angular_1 = require("@ionic/angular");
let P2LoaderComponent = class P2LoaderComponent {
    constructor() {
        this.label = 'Chargement…';
    }
};
exports.P2LoaderComponent = P2LoaderComponent;
__decorate([
    (0, core_1.Input)()
], P2LoaderComponent.prototype, "label", void 0);
exports.P2LoaderComponent = P2LoaderComponent = __decorate([
    (0, core_1.Component)({
        selector: 'p2-loader',
        standalone: true,
        imports: [angular_1.IonicModule],
        template: `
    <div class="wrap">
      <ion-spinner name="crescent" color="primary" />
      @if (label) {
        <p>{{ label }}</p>
      }
    </div>
  `,
        styles: `
    .wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.85rem;
      padding: 3rem 1rem;
      color: var(--cm-muted);
      font-weight: 500;
    }
  `
    })
], P2LoaderComponent);
