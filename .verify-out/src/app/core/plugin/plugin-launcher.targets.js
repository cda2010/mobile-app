"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.targetFromCapability = targetFromCapability;
/** Extrait la route d'une capability — pure, testable hors Angular. */
function targetFromCapability(capability, queryParams) {
    if (!capability) {
        return null;
    }
    const route = capability.route?.trim();
    if (!route) {
        return null;
    }
    return {
        route,
        pluginId: capability.pluginId,
        queryParams
    };
}
