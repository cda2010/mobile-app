"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRANSFER_FALLBACK_NAME = exports.TRANSFER_PRODUCT_CODE = void 0;
/**
 * Produit payment-2 servi par ce plugin — déclaré ici et nulle part ailleurs.
 *
 * Tout le reste (nom, description, `journeyCode`, version) est lu dans le
 * catalogue via `ProductCatalogService` : le plugin apporte le code, payment-2
 * apporte le produit.
 */
exports.TRANSFER_PRODUCT_CODE = 'ACCOUNT_TRANSFER';
/**
 * Libellé de repli, affiché seulement si le catalogue ne répond pas — le nom
 * courant du produit vient de payment-2.
 */
exports.TRANSFER_FALLBACK_NAME = 'Transfert';
