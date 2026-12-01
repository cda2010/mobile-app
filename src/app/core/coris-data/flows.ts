/**
 * Compat — réexporte le moteur money-flow.
 * Préférer `@core/money-flow` / `core/money-flow` pour le nouveau code.
 */
export {
  CONTACTS,
  computeFee,
  FlowRegistryService,
  type Flow,
  type FlowId,
  type FlowLimit,
  type FlowSuccessContext,
  type MoneyFlowRegistration
} from '../money-flow';
