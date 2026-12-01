"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeFee = computeFee;
function computeFee(flow, amount) {
    if (!amount || !flow.feeRate)
        return 0;
    return Math.max(100, Math.round(amount * flow.feeRate));
}
