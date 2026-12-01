/**
 * Re-export mapping formulaires — source : `@payment2/gateway-core`.
 * `GatewayField` ≡ `JourneyField` côté rendu mobile.
 */
export {
  displayHtmlFromIntegrationScreen,
  fieldsFromFormioComponents,
  fieldsFromIntegrationScreen,
  fieldsFromProductCollect,
  hiddenDefaultsFromIntegrationScreen,
  isPassThroughForm,
  mapGatewayField,
  mapGatewayFields,
  productJourneyHint,
  productNeedsLocalCollect,
  withoutPendingAmount
} from '@payment2/gateway-core';
