export interface WalletPayState {
  applePayLinked: boolean;
  googlePayLinked: boolean;
}

export const INITIAL_WALLET_STATE: WalletPayState = {
  applePayLinked: false,
  googlePayLinked: true
};
