import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/store.js';

export const listBeneficiaries = (req, res) => {
  const { accountId } = req.query;
  const list = accountId
    ? db.beneficiaries.filter((b) => b.accountId === accountId)
    : db.beneficiaries;
  res.json({ success: true, data: list });
};

export const addBeneficiary = (req, res) => {
  const { accountId = 'acc_982104', name, accountNumber, bankName, ifscOrRouting = 'FINC0000999' } = req.body;

  if (!name || !accountNumber || !bankName) {
    return res.status(400).json({ success: false, message: 'name, accountNumber, and bankName are required' });
  }

  const beneficiary = {
    id: `ben_${uuidv4().slice(0, 8)}`,
    accountId,
    name,
    accountNumber,
    bankName,
    ifscOrRouting,
    verified: true,
  };

  db.beneficiaries.push(beneficiary);
  res.status(201).json({ success: true, data: beneficiary });
};