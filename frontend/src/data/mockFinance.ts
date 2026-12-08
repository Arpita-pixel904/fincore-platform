import { WalletAccount, Beneficiary, LedgerTransaction } from '@/types/finance';

export const initialWallet: WalletAccount = {
  id: 'acc_982104',
  accountNumber: 'FC-0049-8821',
  currency: 'INR',
  availableBalance: 148500.00,
  heldBalance: 4500.00,
  status: 'ACTIVE',
};

export const initialBeneficiaries: Beneficiary[] = [
  {
    id: 'ben_01',
    name: 'Aarav Sharma',
    accountNumber: 'FC-0091-3340',
    bankName: 'FinCore Digital Bank',
    ifscOrRouting: 'FINC0000102',
    verified: true,
  },
  {
    id: 'ben_02',
    name: 'Meera Nair',
    accountNumber: 'FC-0077-1928',
    bankName: 'Axis Bank',
    ifscOrRouting: 'UTIB0000419',
    verified: true,
  },
];

export const initialTransactions: LedgerTransaction[] = [
  {
    id: 'tx_1004',
    referenceId: 'REF-20261208-04',
    date: '2026-12-08T09:15:00Z',
    description: 'Client Retainer Settlement',
    counterparty: 'Vertex Solutions Pvt Ltd',
    type: 'CREDIT',
    status: 'SETTLED',
    amount: 65000.00,
    balanceAfter: 148500.00,
  },
  {
    id: 'tx_1003',
    referenceId: 'REF-20261207-19',
    date: '2026-12-07T18:40:00Z',
    description: 'Cloud Infrastructure Hold',
    counterparty: 'AWS Billing',
    type: 'DEBIT',
    status: 'PENDING',
    amount: 4500.00,
    balanceAfter: 83500.00,
  },
  {
    id: 'tx_1002',
    referenceId: 'REF-20261205-11',
    date: '2026-12-05T14:20:00Z',
    description: 'Peer Transfer',
    counterparty: 'Aarav Sharma',
    type: 'DEBIT',
    status: 'SETTLED',
    amount: 12000.00,
    balanceAfter: 88000.00,
  },
];