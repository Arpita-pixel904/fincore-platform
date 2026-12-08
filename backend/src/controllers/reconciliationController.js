import {
  runLedgerReconciliation,
  getAuditReports,
  formatAuditReportAsCSV,
} from '../services/reconciliationService.js';
import { notificationHub } from '../realtime/notificationHub.js';

export const triggerReconciliationRun = (req, res) => {
  const { batchDate, injectSimulatedDiscrepancy = false } = req.body || {};

  const report = runLedgerReconciliation({
    batchDate,
    injectSimulatedDiscrepancy: Boolean(injectSimulatedDiscrepancy),
    actor: `${req.user.email} (${req.user.role})`,
  });

  notificationHub.publish({
    type: 'SETTLEMENT_UPDATE',
    severity: report.overallStatus === 'RECONCILED_CLEAN' ? 'INFO' : 'CRITICAL',
    title: `Ledger Reconciliation: ${report.overallStatus}`,
    message: `Run ${report.runId} audited ${report.summary.transactionsAudited} transactions (${report.summary.discrepanciesCount} discrepancies).`,
    metadata: { runId: report.runId, status: report.overallStatus },
  });

  res.status(201).json({
    success: true,
    data: report,
  });
};

export const listAuditHistory = (req, res) => {
  const reports = getAuditReports();
  res.json({
    success: true,
    count: reports.length,
    data: reports,
  });
};

export const exportLatestAuditCSV = (req, res) => {
  let reports = getAuditReports();
  const latest = reports.length > 0 ? reports[0] : runLedgerReconciliation();
  const csvContent = formatAuditReportAsCSV(latest);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="fincore-audit-${latest.runId}.csv"`
  );
  res.status(200).send(csvContent);
};