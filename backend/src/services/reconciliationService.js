import { v4 as uuidv4 } from 'uuid';
import { db } from '../data/store.js';

const auditHistory = [];

export const runLedgerReconciliation = ({
  batchDate = new Date().toISOString().slice(0, 10),
  injectSimulatedDiscrepancy = false,
  actor = 'SYSTEM_CRON',
} = {}) => {
  const runId = `recon_${uuidv4().slice(0, 8)}`;
  const accountChecks = [];
  const settlementMismatches = [];

  let totalCredits = 0;
  let totalDebits = 0;

  // 1. Reconcile each account's ledger entries against stored balance
  for (const account of db.accounts) {
    const accountTxs = db.transactions.filter(
      (t) => t.accountId === account.id && t.status === 'SETTLED'
    );

    const credits = accountTxs
      .filter((t) => t.type === 'CREDIT')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const debits = accountTxs
      .filter((t) => t.type === 'DEBIT')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    totalCredits += credits;
    totalDebits += debits;

    // Latest transaction balanceAfter acts as the computed ledger watermark
    const latestTx = accountTxs[0];
    const computedBalance = latestTx
      ? Number(latestTx.balanceAfter)
      : Number(account.availableBalance);

    const recordedBalance = Number(account.availableBalance);
    const variance = Number((recordedBalance - computedBalance).toFixed(2));

    accountChecks.push({
      accountId: account.id,
      accountNumber: account.accountNumber,
      ownerName: account.ownerName,
      settledTxCount: accountTxs.length,
      totalCredits: Number(credits.toFixed(2)),
      totalDebits: Number(debits.toFixed(2)),
      recordedBalance,
      computedLedgerBalance: computedBalance,
      variance,
      status: variance === 0 ? 'BALANCED' : 'DISCREPANCY_DETECTED',
    });
  }

  // 2. Simulate external clearing rail settlement audit
  const settledTxs = db.transactions.filter((t) => t.status === 'SETTLED');
  settledTxs.forEach((tx, index) => {
    // Optional discrepancy injection for compliance testing
    if (injectSimulatedDiscrepancy && index === 0) {
      settlementMismatches.push({
        transactionId: tx.id,
        referenceId: tx.referenceId,
        internalAmount: Number(tx.amount),
        clearingRailAmount: Number((Number(tx.amount) - 50).toFixed(2)),
        variance: 50.0,
        issueType: 'CLEARING_AMOUNT_MISMATCH',
        recommendedAction: 'HOLD_SETTLEMENT_AND_NOTIFY_FINANCE_ADMIN',
      });
    }
  });

  const allAccountsBalanced = accountChecks.every((a) => a.variance === 0);
  const overallStatus =
    allAccountsBalanced && settlementMismatches.length === 0
      ? 'RECONCILED_CLEAN'
      : 'ACTION_REQUIRED';

  const report = {
    runId,
    batchDate,
    executedBy: actor,
    executedAt: new Date().toISOString(),
    overallStatus,
    summary: {
      accountsAudited: accountChecks.length,
      transactionsAudited: settledTxs.length,
      totalDebitsSettled: Number(totalDebits.toFixed(2)),
      totalCreditsSettled: Number(totalCredits.toFixed(2)),
      discrepanciesCount:
        accountChecks.filter((a) => a.variance !== 0).length +
        settlementMismatches.length,
    },
    accountChecks,
    settlementMismatches,
  };

  auditHistory.unshift(report);
  if (auditHistory.length > 25) auditHistory.pop();

  return report;
};

export const getAuditReports = () => {
  return auditHistory;
};

export const formatAuditReportAsCSV = (report) => {
  const headers = [
    'runId',
    'batchDate',
    'accountId',
    'accountNumber',
    'settledTxCount',
    'totalCredits',
    'totalDebits',
    'recordedBalance',
    'computedLedgerBalance',
    'variance',
    'status',
  ];

  const rows = report.accountChecks.map((row) =>
    [
      report.runId,
      report.batchDate,
      row.accountId,
      row.accountNumber,
      row.settledTxCount,
      row.totalCredits.toFixed(2),
      row.totalDebits.toFixed(2),
      row.recordedBalance.toFixed(2),
      row.computedLedgerBalance.toFixed(2),
      row.variance.toFixed(2),
      row.status,
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
};