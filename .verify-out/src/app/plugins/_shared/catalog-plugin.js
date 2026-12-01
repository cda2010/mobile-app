"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CatalogPlugin = void 0;
/** Base minimale — plugins feature / catalogue. */
class CatalogPlugin {
    constructor() {
        this.version = '1.0.0';
        this.kind = 'feature';
    }
    initialize(_context) {
        return Promise.resolve();
    }
    routes() {
        return [];
    }
    menu() {
        return [];
    }
    services() {
        return [];
    }
    profileEntries() {
        return [];
    }
    quickActions() {
        return [];
    }
    flows() {
        return [];
    }
    tabs() {
        return [];
    }
    infoLists() {
        return [];
    }
    /** Override dans chaque plugin : `plugins/<id>/i18n.ts`. */
    messages() {
        return {};
    }
    capabilities() {
        return [];
    }
    permissions() {
        return [];
    }
    destroy() {
        return Promise.resolve();
    }
}
exports.CatalogPlugin = CatalogPlugin;
