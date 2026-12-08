#### Step 2: Create Production Operations Runbook (`fincore-platform/docs/OPERATIONS_RUNBOOK.md`)

Naya folder `fincore-platform/docs` banayein aur usme **`OPERATIONS_RUNBOOK.md`** create karein:

```markdown
# FinCore Production Operations & Compliance Runbook

## 1. Role-Based Access & Authentication Credentials (Sandbox)

| Role | Email | Login OTP | Step-Up Transfer OTP (`> ₹10,000`) | Permitted Operations |
| :--- | :--- | :--- | :--- | :--- |
| `CUSTOMER` | `arpita@fincore.io` | `482910` | `917305` | Wallet balance, beneficiaries, fund transfers |
| `FINANCE_ADMIN` | `admin@fincore.io` | `482910` | `917305` | Ledger reconciliation, CSV export, DLQ job replay |

---

## 2. Standard Operating Procedures (SOPs)

### SOP-01: Daily End-of-Day Ledger Reconciliation
1. Authenticate as `FINANCE_ADMIN` (`POST /api/auth/login` $\rightarrow$ `POST /api/auth/verify-mfa`).
2. Trigger reconciliation via `POST /api/reconciliation/run` or click **Run Clean Audit** inside `/ops`.
3. Confirm `"overallStatus": "RECONCILED_CLEAN"` and `"variance": 0` across all wallet and clearing accounts.
4. Export the signed audit artifact via `GET /api/reconciliation/export/csv`.

### SOP-02: Clearing Discrepancy Investigation (`ACTION_REQUIRED`)
* **Trigger:** `CLEARING_AMOUNT_MISMATCH` or non-zero ledger variance alert on SSE stream.
* **Action:**
  1. Freeze outbound batch clearing for the flagged `transactionId`.
  2. Compare internal double-entry `CREDIT`/`DEBIT` journal legs against downstream rail UTR logs.
  3. Post an offsetting adjustment journal entry via `FINANCE_ADMIN` and re-run `POST /api/reconciliation/run` until variance returns to `0.00`.

### SOP-03: Dead-Letter Queue (DLQ) Incident Recovery
* **Trigger:** `DLQ_ALERT` (`CRITICAL`) after 3 exponential backoff retries (`500ms`, `1000ms`, `2000ms`) fail due to downstream rail timeout (`504`).
* **Action:**
  1. Inspect failed jobs at `GET /api/queue/metrics` or in the `/ops` DLQ Recovery panel.
  2. Verify downstream rail health.
  3. Execute `POST /api/queue/dlq/:jobId/replay` (or click **Replay Job** in `/ops`). Idempotency keys (`processedEvents`) ensure zero duplicate ledger postings.

---

## 3. 15-Assessment Delivery Matrix

1. **Assessment 01:** Next.js 16 Customer Banking Dashboard & Vercel Deployment
2. **Assessment 02:** Node.js/Express REST APIs for Accounts, Beneficiaries & Transfers
3. **Assessment 03:** PostgreSQL Double-Entry Ledger Schema, SQL Triggers & Prisma Seed
4. **Assessment 04:** JWT Authentication, 4-Tier RBAC & Step-Up Transaction MFA (`> ₹10,000`)
5. **Assessment 05:** Python FastAPI Exact `Decimal` Fee, GST, Interest & EMI Engine
6. **Assessment 06:** NumPy/Pandas Z-Score Anomaly Detection & Velocity Risk Scoring
7. **Assessment 07:** Idempotent Async Payment Worker with Exponential Backoff & DLQ
8. **Assessment 08:** Real-Time Server-Sent Events (SSE) Notification & Activity Stream
9. **Assessment 09:** Automated Three-Way Ledger Reconciliation & CSV Audit Reports
10. **Assessment 10:** Unified Compliance & Operations Console (`/ops`)
11. **Assessment 11:** Multi-Service Dockerfiles & `docker-compose.yml` Orchestration
12. **Assessment 12:** Automated Integration (`node:test`) & Python (`pytest`) Test Suites
13. **Assessment 13:** GitHub Actions Multi-Service CI/CD Pipeline
14. **Assessment 14:** OpenAPI 3.0 Specification & Interactive Swagger Portal (`/api/docs`)
15. **Assessment 15:** Executive Architecture Documentation & Production Operations Runbook