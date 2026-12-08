export const authStore = {
  users: [
    {
      id: 'usr_cust_01',
      email: 'arpita@fincore.io',
      name: 'Arpita Gupta',
      role: 'CUSTOMER',
      accountId: 'acc_982104',
      mfaEnabled: true,
    },
    {
      id: 'usr_agent_01',
      email: 'agent@fincore.io',
      name: 'Support Agent',
      role: 'AGENT',
      accountId: null,
      mfaEnabled: true,
    },
    {
      id: 'usr_comp_01',
      email: 'compliance@fincore.io',
      name: 'Compliance Officer',
      role: 'COMPLIANCE',
      accountId: null,
      mfaEnabled: true,
    },
    {
      id: 'usr_admin_01',
      email: 'admin@fincore.io',
      name: 'Finance Admin',
      role: 'FINANCE_ADMIN',
      accountId: null,
      mfaEnabled: true,
    },
  ],
  mfaChallenges: new Map(), // challengeId -> { userId, otp, purpose, expiresAt }
};
export const db = {
  accounts: [
    {
      id: 'acc_982104',
      accountNumber: 'FC-0049-8821',
      ownerName: 'Arpita Gupta',
      currency: 'INR',
      availableBalance: 148500.0,
      heldBalance: 4500.0,
      status: 'ACTIVE',
    },
    {
      id: 'acc_982105',
      accountNumber: 'FC-0091-3340',
      ownerName: 'Aarav Sharma',
      currency: 'INR',
      availableBalance: 52000.0,
      heldBalance: 0.0,
      status: 'ACTIVE',
    },
  ],
  beneficiaries: [
    {
      id: 'ben_01',
      accountId: 'acc_982104',
      name: 'Aarav Sharma',
      accountNumber: 'FC-0091-3340',
      bankName: 'FinCore Digital Bank',
      ifscOrRouting: 'FINC0000102',
      verified: true,
    },
  ],
  paymentIntents: [],
  disputes: [],
  transactions: [
    {
      id: 'tx_1004',
      accountId: 'acc_982104',
      referenceId: 'REF-20261208-04',
      date: '2026-12-08T09:15:00Z',
      description: 'Client Retainer Settlement',
      counterparty: 'Vertex Solutions Pvt Ltd',
      type: 'CREDIT',
      status: 'SETTLED',
      amount: 65000.0,
      balanceAfter: 148500.0,
    },
  ],
};