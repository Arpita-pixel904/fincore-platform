const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
const ANALYTICS_URL = process.env.NEXT_PUBLIC_ANALYTICS_URL || 'http://localhost:8000';

export async function loginWithMFA(email: string) {
  const loginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!loginRes.ok) throw new Error('Backend auth service unreachable');
  const loginJson = await loginRes.json();

  const verifyRes = await fetch(`${BACKEND_URL}/api/auth/verify-mfa`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      challengeId: loginJson.data.challengeId,
      otp: loginJson.data.simulatedOtpHint || '482910',
    }),
  });
  if (!verifyRes.ok) throw new Error('MFA verification failed');
  const verifyJson = await verifyRes.json();
  return verifyJson.data as {
    accessToken: string;
    user: { id: string; name: string; email: string; role: string };
  };
}

export async function runReconciliation(token: string, injectSimulatedDiscrepancy = false) {
  const res = await fetch(`${BACKEND_URL}/api/reconciliation/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ injectSimulatedDiscrepancy }),
  });
  if (!res.ok) throw new Error('Reconciliation run failed');
  return (await res.json()).data;
}

export async function fetchQueueMetrics(token: string) {
  const res = await fetch(`${BACKEND_URL}/api/queue/metrics`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch queue metrics');
  return (await res.json()).data;
}

export async function replayDlqJob(token: string, jobId: string) {
  const res = await fetch(`${BACKEND_URL}/api/queue/dlq/${jobId}/replay`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to replay DLQ job');
  return await res.json();
}

export async function simulateAlert(token: string) {
  const res = await fetch(`${BACKEND_URL}/api/notifications/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      type: 'RISK_ALERT',
      severity: 'WARNING',
      title: 'High-Velocity Transfer Burst',
      message: 'Compliance rule triggered: 4 rapid transfers on FC-0049-8821.',
    }),
  });
  if (!res.ok) throw new Error('Failed to simulate alert');
  return (await res.json()).data;
}

export async function fetchSyntheticRiskReport(sampleSize = 200) {
  const res = await fetch(
    `${ANALYTICS_URL}/api/risk/synthetic-report?sample_size=${sampleSize}`
  );
  if (!res.ok) throw new Error('Python analytics service unreachable');
  return await res.json();
}

export { BACKEND_URL, ANALYTICS_URL };