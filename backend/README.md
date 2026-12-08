# FinCore Core Backend — Double-Entry Ledger & Payment Processing API

Node.js & Express REST API powering **FinCore's** core banking ledger, security enforcement, asynchronous settlement pipeline, and real-time event streaming.

## Key Capabilities
* **Double-Entry Accounting (PostgreSQL + Prisma):** Immutable debit/credit journal entries with zero-sum balance validation.
* **Security & Governance:** JWT authentication, 4-tier RBAC (`CUSTOMER`, `AGENT`, `COMPLIANCE`, `FINANCE_ADMIN`), and Step-Up Transaction MFA for transfers exceeding ₹10,000.
* **Async Event Pipeline:** Idempotent payment processing with exponential backoff retries (`500ms`, `1000ms`, `2000ms`) and Dead-Letter Queue (DLQ) replay.
* **Real-Time SSE & Audit Engine:** Live Server-Sent Events (`/api/notifications/stream`), automated three-way reconciliation (`/api/reconciliation/run`), and interactive Swagger UI (`/api/docs`).

## Environment Variables (`backend/.env`)
```env
PORT=5000
DATABASE_URL=postgresql://fincore_admin:fincore_secret_password@localhost:5433/fincore_db?schema=public
REDIS_URL=redis://localhost:6379
ANALYTICS_SERVICE_URL=http://localhost:8000
JWT_SECRET=fincore_super_secret_jwt_key_2026

### Run & Test
npm install
npx prisma generate
npm run dev      # Starts API on http://localhost:5000 (Swagger at /api/docs)
npm test         # Runs 6/6 integration, RBAC, Step-Up MFA & reconciliation tests