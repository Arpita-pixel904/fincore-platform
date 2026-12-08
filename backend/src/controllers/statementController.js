import { db } from '../data/store.js';

export const getStatement = (req, res) => {
  const { accountId = 'acc_982104', type, status } = req.query;
  let records = db.transactions.filter((t) => t.accountId === accountId);

  if (type) records = records.filter((t) => t.type === type.toUpperCase());
  if (status) records = records.filter((t) => t.status === status.toUpperCase());

  res.json({
    success: true,
    count: records.length,
    data: records,
  });
};