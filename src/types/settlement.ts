import { FxLock } from './fx';

// SETTLEMENT: repaying what is owed. ADVANCE: paid before any expenses exist.
// Both change balances the same way. Older records have no kind and count as SETTLEMENT.
export type SettlementKind = 'SETTLEMENT' | 'ADVANCE';

export type Settlement = {
  id: string;
  groupId: string;
  createdBy: string;
  paidBy: string;
  paidTo: string;
  amount: number;
  currency: string;
  originalAmount?: number;
  originalCurrency?: string;
  baseCurrency?: string;
  amountInBase?: number;
  fx?: FxLock;
  kind?: SettlementKind;
  method: 'CASH' | 'UPI' | 'MANUAL';
  note?: string;
  status: 'COMPLETED';
  settledAt?: any;
  createdAt?: any;
};
