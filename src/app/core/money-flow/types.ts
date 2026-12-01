/** Types du moteur money-flow partagé (shell `/flow` + `/pin-confirm`). */

export type FlowId = string;

export type Flow = {
  title: string;
  sub: string;
  chips: string[];
  /** Cartes canal (si présent, remplace les chips texte) */
  channelCards?: { icon: string; label: string }[];
  contacts: boolean;
  label: string;
  feeRate: number;
  feeNote: string;
  delay: string;
  delayShort: string;
  okTitle: string;
  refLabel?: string;
  refIcon?: string;
  refValue?: string;
  partyLabel?: string;
  partyName?: string;
  partySub?: string;
  partyIcon?: string;
};

export type FlowLimit = {
  used: number;
  max: number;
  verb: string;
};

export type FlowSuccessContext = {
  amount: number;
  contactName: string;
  channel: number;
  w2bReversed: boolean;
  formatFcfa: (n: number) => string;
};

export type MoneyFlowRegistration = {
  id: FlowId;
  flow: Flow;
  limit: FlowLimit;
  successBody?: (ctx: FlowSuccessContext) => string;
};
