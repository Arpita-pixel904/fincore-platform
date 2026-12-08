export type TransactionType = 'CREDIT' | 'DEBIT';
export type TransactionStatus = 'SETTLED' | 'PENDING' | 'REVERSED';

export interface WalletAccount {
  id: string;
  accountNumber: string;
  currency: string;
  availableBalance: number;
  heldBalance: number;
  status: 'ACTIVE' | 'FROZEN';
}

export interface Beneficiary {
  id: string;
  name: string;
  accountNumber: string;
  bankName: string;
  ifscOrRouting: string;
  verified: boolean;
}

export interface LedgerTransaction {
  id: string;
  referenceId: string;
  date: string;
  description: string;
  counterparty: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: number;
  balanceAfter: number;
}