import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/store.js';
import { notificationHub } from '../realtime/notificationHub.js';

export const initiateTransfer = (req, res) => {
  const { fromAccountId = 'acc_982104', beneficiaryId, amount, description = 'Fund Transfer' } = req.body;
  const numericAmount = Number(amount);

  if (!beneficiaryId || !numericAmount || numericAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Valid beneficiaryId and positive amount required' });
  }

  const sender = db.accounts.find((a) => a.id === fromAccountId);
  const beneficiary = db.beneficiaries.find((b) => b.id === beneficiaryId);

  if (!sender || !beneficiary) {
    return res.status(404).json({ success: false, message: 'Sender account or beneficiary not found' });
  }

  if (sender.status !== 'ACTIVE') {
    return res.status(403).json({ success: false, message: 'Sender account is frozen' });
  }

  if (sender.availableBalance < numericAmount) {
    return res.status(422).json({ success: false, message: 'Insufficient available balance' });
  }

  sender.availableBalance = Number((sender.availableBalance - numericAmount).toFixed(2));

  const tx = {
    id: `tx_${uuidv4().slice(0, 8)}`,
    accountId: sender.id,
    referenceId: `REF-${Date.now().toString().slice(-8)}`,
    date: new Date().toISOString(),
    description,
    counterparty: beneficiary.name,
    type: 'DEBIT',
    status: 'SETTLED',
    amount: numericAmount,
    balanceAfter: sender.availableBalance,
  };

  db.transactions.unshift(tx);

  notificationHub.publish({
    type: 'TRANSFER_SENT',
    severity: numericAmount > 10000 ? 'WARNING' : 'INFO',
    title: 'Outbound Transfer Executed',
    message: `₹${numericAmount.toLocaleString('en-IN')} debited via FinCore instant rail.`,
    metadata: { transactionId: tx.id, amount: numericAmount },
  });

  res.status(201).json({ success: true, data: tx });
};

export const createPaymentIntent = (req, res) => {
  const { accountId = 'acc_982104', amount, merchantName } = req.body;
  const numericAmount = Number(amount);

  const account = db.accounts.find((a) => a.id === accountId);
  if (!account || !numericAmount || numericAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Valid accountId and positive amount required' });
  }

  if (account.availableBalance < numericAmount) {
    return res.status(422).json({ success: false, message: 'Insufficient funds for authorization hold' });
  }

  account.availableBalance = Number((account.availableBalance - numericAmount).toFixed(2));
  account.heldBalance = Number((account.heldBalance + numericAmount).toFixed(2));

  const intent = {
    id: `pi_${uuidv4().slice(0, 8)}`,
    accountId,
    merchantName: merchantName || 'Merchant Checkout',
    amount: numericAmount,
    status: 'AUTHORIZED_HOLD',
    createdAt: new Date().toISOString(),
  };

  db.paymentIntents.push(intent);
  res.status(201).json({ success: true, data: intent });
};

export const reverseTransaction = (req, res) => {
  const originalTx = db.transactions.find((t) => t.id === req.params.id);
  if (!originalTx) {
    return res.status(404).json({ success: false, message: 'Transaction not found' });
  }
  if (originalTx.status === 'REVERSED') {
    return res.status(409).json({ success: false, message: 'Transaction already reversed' });
  }

  const account = db.accounts.find((a) => a.id === originalTx.accountId);
  if (originalTx.type === 'DEBIT') {
    account.availableBalance = Number((account.availableBalance + originalTx.amount).toFixed(2));
  } else {
    account.availableBalance = Number((account.availableBalance - originalTx.amount).toFixed(2));
  }

  originalTx.status = 'REVERSED';

  const reversalTx = {
    id: `tx_${uuidv4().slice(0, 8)}`,
    accountId: account.id,
    referenceId: `REV-${originalTx.referenceId}`,
    date: new Date().toISOString(),
    description: `Reversal for ${originalTx.referenceId}`,
    counterparty: originalTx.counterparty,
    type: originalTx.type === 'DEBIT' ? 'CREDIT' : 'DEBIT',
    status: 'SETTLED',
    amount: originalTx.amount,
    balanceAfter: account.availableBalance,
  };

  db.transactions.unshift(reversalTx);
  res.status(201).json({ success: true, data: { originalTx, reversalTx } });
};

export const raiseDispute = (req, res) => {
  const { transactionId, reason } = req.body;
  const tx = db.transactions.find((t) => t.id === transactionId);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'Transaction not found' });
  }

  const dispute = {
    id: `dsp_${uuidv4().slice(0, 8)}`,
    transactionId,
    reason: reason || 'Unauthorized or incorrect charge',
    status: 'OPEN',
    createdAt: new Date().toISOString(),
  };

  db.disputes.push(dispute);
  res.status(201).json({ success: true, data: dispute });
};