import { db } from '../data/store.js';

export const getAccountById = (req, res) => {
  const account = db.accounts.find((a) => a.id === req.params.id);
  if (!account) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }
  res.json({ success: true, data: account });
};

export const getWalletSummary = (req, res) => {
  const account = db.accounts.find((a) => a.id === req.params.id);
  if (!account) {
    return res.status(404).json({ success: false, message: 'Wallet not found' });
  }
  res.json({
    success: true,
    data: {
      accountId: account.id,
      currency: account.currency,
      availableBalance: account.availableBalance,
      heldBalance: account.heldBalance,
      totalLedgerBalance: Number((account.availableBalance + account.heldBalance).toFixed(2)),
      status: account.status,
    },
  });
};