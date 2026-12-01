export type ScheduleStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';
export type ScheduleFrequency = 'ONCE' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';

export interface ScheduledPaymentRow {
  id: string;
  label: string;
  productCode: string;
  amount: number;
  currency: string;
  frequency: ScheduleFrequency;
  nextRunAt: string;
  status: ScheduleStatus;
  destinationProvider?: string;
  destPhone?: string;
  destAccount?: string;
  beneficiaryLabel?: string;
  billerCode?: string;
  subscriberReference?: string;
  sourceRail?: string;
  sourcePaymentOrderId?: string;
}

export function mapScheduledPayment(raw: Record<string, unknown>): ScheduledPaymentRow {
  const str = (k: string): string | undefined => {
    const v = raw[k];
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  const amountRaw = raw['amount'];
  const amount =
    typeof amountRaw === 'number'
      ? amountRaw
      : typeof amountRaw === 'string'
        ? Number(amountRaw)
        : 0;
  return {
    id: String(raw['id'] ?? ''),
    label: str('label') || 'Paiement',
    productCode: str('productCode') || '',
    amount: Number.isFinite(amount) ? amount : 0,
    currency: str('currency') || 'XOF',
    frequency: (str('frequency') as ScheduleFrequency) || 'MONTHLY',
    nextRunAt: str('nextRunAt') || '',
    status: (str('status') as ScheduleStatus) || 'ACTIVE',
    destinationProvider: str('destinationProvider'),
    destPhone: str('destPhone'),
    destAccount: str('destAccount'),
    beneficiaryLabel: str('beneficiaryLabel'),
    billerCode: str('billerCode'),
    subscriberReference: str('subscriberReference'),
    sourceRail: str('sourceRail'),
    sourcePaymentOrderId: str('sourcePaymentOrderId')
  };
}

export function scheduleIcon(row: ScheduledPaymentRow): string {
  const code = row.productCode.toUpperCase();
  if (code.includes('BILL')) return 'receipt-outline';
  if (code.includes('TRANSFER') || code.includes('RTGS') || code.includes('SWIFT')) {
    return 'swap-horizontal-outline';
  }
  return 'calendar-outline';
}

export function scheduleSub(row: ScheduledPaymentRow): string {
  return (
    row.beneficiaryLabel ||
    row.billerCode ||
    row.destPhone ||
    row.destAccount ||
    row.destinationProvider ||
    row.productCode
  );
}
