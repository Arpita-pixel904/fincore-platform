import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

describe('FinCore Backend FinTech API Integration Suite', () => {
  let customerToken = '';
  let adminToken = '';

  it('1. GET /health - should verify backend service health', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.ok(['OK', 'UP'].includes(res.body.status));
  });

  it('2. POST /api/auth/login & /verify-mfa - should authenticate CUSTOMER and FINANCE_ADMIN', async () => {
    const custLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'arpita@fincore.io' });
    assert.equal(custLogin.status, 200);

    const custVerify = await request(app)
      .post('/api/auth/verify-mfa')
      .send({ challengeId: custLogin.body.data.challengeId, otp: '482910' });
    assert.equal(custVerify.status, 200);
    assert.ok(custVerify.body.data.accessToken);
    customerToken = custVerify.body.data.accessToken;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@fincore.io' });
    assert.equal(adminLogin.status, 200);

    const adminVerify = await request(app)
      .post('/api/auth/verify-mfa')
      .send({ challengeId: adminLogin.body.data.challengeId, otp: '482910' });
    assert.equal(adminVerify.status, 200);
    adminToken = adminVerify.body.data.accessToken;
  });

  it('3. RBAC Security - should block CUSTOMER from running ledger reconciliation (403)', async () => {
    const res = await request(app)
      .post('/api/reconciliation/run')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({});
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN_ROLE');
  });

  it('4. Step-Up MFA Guard - should require step-up headers for transfers > ₹10,000', async () => {
    const blocked = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        beneficiaryId: 'ben_01',
        amount: 15000,
        description: 'High value transfer test',
      });
    assert.equal(blocked.status, 428);

    // Fetch live step-up challengeId from 428 response or /api/auth/mfa/challenge
    let stepUpChallengeId =
      blocked.body?.data?.challengeId || blocked.body?.challengeId;

    if (!stepUpChallengeId) {
      const challengeRes = await request(app)
        .post('/api/auth/mfa/challenge')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ purpose: 'HIGH_VALUE_TRANSFER', amount: 15000 });
      stepUpChallengeId =
        challengeRes.body?.data?.challengeId || challengeRes.body?.challengeId;
    }

    const approved = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('x-mfa-challenge-id', stepUpChallengeId)
      .set('x-mfa-otp', '917305')
      .send({
        beneficiaryId: 'ben_01',
        amount: 15000,
        description: 'Approved high value transfer',
      });
    assert.equal(approved.status, 201);
    assert.equal(approved.body.data.status, 'SETTLED');
  });

  it('5. Async Payment Queue - should enforce idempotency on duplicate eventId', async () => {
    const payload = {
      eventId: 'evt_test_idempotent_99',
      transactionId: 'tx_990',
      amount: 2500,
      rail: 'IMPS',
    };

    const first = await request(app)
      .post('/api/queue/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);
    assert.equal(first.status, 202);
    assert.equal(first.body.data.status, 'ENQUEUED');

    await new Promise((r) => setTimeout(r, 250));

    const duplicate = await request(app)
      .post('/api/queue/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.data.status, 'DUPLICATE_IGNORED');
  });

  it('6. Ledger Reconciliation - should audit accounts cleanly for FINANCE_ADMIN', async () => {
    const res = await request(app)
      .post('/api/reconciliation/run')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    assert.equal(res.status, 201);
    assert.equal(res.body.data.overallStatus, 'RECONCILED_CLEAN');
  });
});