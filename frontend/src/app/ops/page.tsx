'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Download,
  Play,
  ArrowLeft,
  Server,
  Layers,
} from 'lucide-react';
import {
  BACKEND_URL,
  loginWithMFA,
  runReconciliation,
  fetchQueueMetrics,
  replayDlqJob,
  simulateAlert,
  fetchSyntheticRiskReport,
} from '@/lib/fincoreApi';

export default function OperationsConsolePage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string>('admin@fincore.io (FINANCE_ADMIN)');
  const [connectionMode, setConnectionMode] = useState<'LIVE' | 'SIMULATED'>('LIVE');

  const [reconReport, setReconReport] = useState<any>(null);
  const [queueMetrics, setQueueMetrics] = useState<any>(null);
  const [riskReport, setRiskReport] = useState<any>(null);
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusBanner, setStatusBanner] = useState<string>('');

  const loadFallbackState = useCallback(() => {
    setConnectionMode('SIMULATED');
    setReconReport({
      runId: 'recon_demo_901',
      batchDate: '2026-12-09',
      overallStatus: 'RECONCILED_CLEAN',
      summary: {
        accountsAudited: 2,
        transactionsAudited: 4,
        totalDebitsSettled: 29500,
        totalCreditsSettled: 148500,
        discrepanciesCount: 0,
      },
      accountChecks: [
        {
          accountNumber: 'FC-0049-8821',
          ownerName: 'Arpita Gupta',
          recordedBalance: 148500,
          computedLedgerBalance: 148500,
          variance: 0,
          status: 'BALANCED',
        },
        {
          accountNumber: 'FC-SYS-CLEARING-01',
          ownerName: 'FinCore Clearing',
          recordedBalance: 10000000,
          computedLedgerBalance: 10000000,
          variance: 0,
          status: 'BALANCED',
        },
      ],
      settlementMismatches: [],
    });
    setQueueMetrics({
      totalJobs: 6,
      completed: 5,
      retrying: 0,
      deadLetterCount: 1,
      idempotentKeysTracked: 5,
      deadLetterQueue: [
        {
          jobId: 'job_dlq_demo1',
          eventId: 'evt_dlq_003',
          failureReason: 'DOWNSTREAM_NPCI_RAIL_TIMEOUT (504)',
          attempts: 3,
        },
      ],
    });
    setRiskReport({
      total_simulated_transactions: 200,
      flagged_anomalies_count: 16,
      anomaly_rate_percent: 8.0,
      mean_amount: 7034.54,
      std_dev_amount: 16954.24,
    });
    setLiveEvents([
      {
        id: 'ntf_init_1',
        type: 'SYSTEM_SECURITY',
        severity: 'INFO',
        title: 'Double-Entry Ledger Active',
        message: 'PostgreSQL triggers & step-up MFA (> ₹10,000) enforced.',
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const bootstrapConsole = useCallback(async () => {
    setLoading(true);
    try {
      const auth = await loginWithMFA('admin@fincore.io');
      setToken(auth.accessToken);
      setAdminUser(`${auth.user.email} (${auth.user.role})`);
      setConnectionMode('LIVE');

      const [recon, queue] = await Promise.all([
        runReconciliation(auth.accessToken, false),
        fetchQueueMetrics(auth.accessToken),
      ]);
      setReconReport(recon);
      setQueueMetrics(queue);

      try {
        const risk = await fetchSyntheticRiskReport(200);
        setRiskReport(risk);
      } catch {
        setRiskReport({
          total_simulated_transactions: 200,
          flagged_anomalies_count: 16,
          anomaly_rate_percent: 8.0,
          mean_amount: 7034.54,
          std_dev_amount: 16954.24,
        });
      }
    } catch {
      loadFallbackState();
    } finally {
      setLoading(false);
    }
  }, [loadFallbackState]);

  useEffect(() => {
    bootstrapConsole();
  }, [bootstrapConsole]);

  useEffect(() => {
    if (connectionMode !== 'LIVE') return;
    const eventSource = new EventSource(`${BACKEND_URL}/api/notifications/stream`);

    eventSource.addEventListener('CONNECTED', (e: MessageEvent) => {
      const parsed = JSON.parse(e.data);
      setLiveEvents((prev) => [
        {
          id: parsed.clientId,
          type: 'SSE_CONNECTED',
          severity: 'INFO',
          title: 'Live Activity Stream Connected',
          message: parsed.message,
          createdAt: parsed.timestamp,
        },
        ...prev.slice(0, 9),
      ]);
    });

    eventSource.addEventListener('ACTIVITY_EVENT', (e: MessageEvent) => {
      const parsed = JSON.parse(e.data);
      setLiveEvents((prev) => [parsed, ...prev.slice(0, 9)]);
    });

    return () => eventSource.close();
  }, [connectionMode]);

  const handleAuditRun = async (injectDiscrepancy: boolean) => {
    setStatusBanner('Running double-entry ledger reconciliation...');
    if (connectionMode === 'LIVE' && token) {
      const data = await runReconciliation(token, injectDiscrepancy);
      setReconReport(data);
      setStatusBanner(`Audit ${data.runId} completed: ${data.overallStatus}`);
    } else {
      setReconReport((prev: any) => ({
        ...prev,
        overallStatus: injectDiscrepancy ? 'ACTION_REQUIRED' : 'RECONCILED_CLEAN',
        summary: {
          ...prev.summary,
          discrepanciesCount: injectDiscrepancy ? 1 : 0,
        },
        settlementMismatches: injectDiscrepancy
          ? [
              {
                transactionId: 'tx_1004',
                referenceId: 'REF-20261209-04',
                variance: 50,
                issueType: 'CLEARING_AMOUNT_MISMATCH',
              },
            ]
          : [],
      }));
      setStatusBanner(
        injectDiscrepancy
          ? 'Simulated discrepancy detected (₹50 clearing mismatch)'
          : 'All ledger accounts reconciled clean (₹0.00 variance)'
      );
    }
  };

  const handleSimulateLiveAlert = async () => {
    if (connectionMode === 'LIVE' && token) {
      await simulateAlert(token);
      setStatusBanner('Real-time risk alert broadcast over SSE stream!');
    } else {
      setLiveEvents((prev) => [
        {
          id: `ntf_${Date.now()}`,
          type: 'RISK_ALERT',
          severity: 'WARNING',
          title: 'Velocity Spike Detected',
          message: '3 rapid outbound transfers within 10m on FC-0049-8821.',
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 9),
      ]);
    }
  };

  const handleReplayDLQ = async (jobId: string) => {
    if (connectionMode === 'LIVE' && token) {
      await replayDlqJob(token, jobId);
      setTimeout(async () => {
        const updated = await fetchQueueMetrics(token);
        setQueueMetrics(updated);
      }, 400);
      setStatusBanner(`Replayed DLQ job ${jobId} for settlement`);
    } else {
      setQueueMetrics((prev: any) => ({
        ...prev,
        completed: prev.completed + 1,
        deadLetterCount: 0,
        deadLetterQueue: [],
      }));
      setStatusBanner(`Replayed DLQ job ${jobId} (Simulated)`);
    }
  };

  const handleDownloadCSV = () => {
    if (!reconReport) return;
    const csvRows = [
      'runId,batchDate,accountNumber,ownerName,recordedBalance,computedLedgerBalance,variance,status',
      ...(reconReport.accountChecks || []).map(
        (a: any) =>
          `${reconReport.runId},${reconReport.batchDate},${a.accountNumber},${a.ownerName},${a.recordedBalance},${a.computedLedgerBalance},${a.variance},${a.status}`
      ),
    ].join('\n');

    const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fincore-audit-${reconReport.runId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs text-emerald-400 hover:text-emerald-300 mb-2"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Customer Wallet
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              FinCore Compliance & Operations Console
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Authenticated as <span className="text-slate-200 font-medium">{adminUser}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                connectionMode === 'LIVE'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              {connectionMode === 'LIVE' ? 'LIVE MICROSERVICES CONNECTED' : 'DEMO FALLBACK MODE'}
            </span>
            <button
              onClick={bootstrapConsole}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-2 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Telemetry
            </button>
          </div>
        </div>

        {statusBanner && (
          <div className="p-3 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-sm">
            {statusBanner}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase">Reconciliation Status</p>
            <div className="mt-2 flex items-center gap-2">
              {reconReport?.overallStatus === 'RECONCILED_CLEAN' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              )}
              <span className="text-lg font-bold">
                {reconReport?.overallStatus || 'LOADING...'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Discrepancies: {reconReport?.summary?.discrepanciesCount ?? 0}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase">Async Event Pipeline</p>
            <p className="text-2xl font-bold mt-2 text-emerald-400">
              {queueMetrics?.completed ?? 0} / {queueMetrics?.totalJobs ?? 0}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              DLQ Count: {queueMetrics?.deadLetterCount ?? 0} | Idempotent Keys:{' '}
              {queueMetrics?.idempotentKeysTracked ?? 0}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase">Python Risk Anomaly Rate</p>
            <p className="text-2xl font-bold mt-2 text-amber-400">
              {riskReport?.anomaly_rate_percent ?? 8.0}%
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {riskReport?.flagged_anomalies_count ?? 16} flagged out of{' '}
              {riskReport?.total_simulated_transactions ?? 200} tx
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400 uppercase">Live SSE Alerts</p>
            <p className="text-2xl font-bold mt-2 text-sky-400">{liveEvents.length}</p>
            <button
              onClick={handleSimulateLiveAlert}
              className="mt-2 text-xs text-sky-300 hover:underline flex items-center gap-1"
            >
              <Activity className="w-3.5 h-3.5" /> Trigger Test Alert
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-400" />
                <h2 className="text-lg font-semibold">Double-Entry Ledger Reconciliation</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleAuditRun(false)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  Run Clean Audit
                </button>
                <button
                  onClick={() => handleAuditRun(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-xs font-semibold text-white"
                >
                  Simulate Mismatch
                </button>
                <button
                  onClick={handleDownloadCSV}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3">Account</th>
                    <th className="py-3">Owner</th>
                    <th className="py-3 text-right">Recorded (₹)</th>
                    <th className="py-3 text-right">Ledger (₹)</th>
                    <th className="py-3 text-right">Variance</th>
                    <th className="py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {(reconReport?.accountChecks || []).map((acc: any) => (
                    <tr key={acc.accountNumber}>
                      <td className="py-3 font-mono text-xs text-slate-300">{acc.accountNumber}</td>
                      <td className="py-3">{acc.ownerName}</td>
                      <td className="py-3 text-right font-mono">
                        {Number(acc.recordedBalance).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 text-right font-mono">
                        {Number(acc.computedLedgerBalance).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 text-right font-mono">₹{acc.variance}</td>
                      <td className="py-3 text-right">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-400">
                          {acc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {reconReport?.settlementMismatches?.length > 0 && (
              <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  Clearing Settlement Discrepancy Flagged
                </p>
                {reconReport.settlementMismatches.map((m: any) => (
                  <p key={m.transactionId}>
                    Tx <span className="font-mono">{m.transactionId}</span> ({m.referenceId}):{' '}
                    {m.issueType} — Variance ₹{m.variance}
                  </p>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-slate-800">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">
                Dead-Letter Queue (DLQ) Recovery
              </h3>
              {queueMetrics?.deadLetterQueue?.length > 0 ? (
                <div className="space-y-2">
                  {queueMetrics.deadLetterQueue.map((job: any) => (
                    <div
                      key={job.jobId}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-mono text-amber-400">{job.jobId}</span> ({job.eventId}
                        ) — <span className="text-rose-400">{job.failureReason}</span>
                      </div>
                      <button
                        onClick={() => handleReplayDLQ(job.jobId)}
                        className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" /> Replay Job
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No failed jobs in Dead-Letter Queue. All async workers healthy.
                </p>
              )}
            </div>
          </div>

          <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Activity className="w-5 h-5 text-sky-400" />
                Real-Time SSE Stream
              </h2>
              <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                Live Feed
              </span>
            </div>

            <div className="space-y-3 max-h-105 overflow-y-auto pr-1">              
                {liveEvents.map((ev, idx) => (
                <div
                  key={`${ev.id}-${idx}`}
                  className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{ev.title}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        ev.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-400'
                          : ev.severity === 'WARNING'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {ev.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{ev.message}</p>
                  <p className="text-[10px] text-slate-600 font-mono">
                    {new Date(ev.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}