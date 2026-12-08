# FinCore — Enterprise Digital Wallet, Double-Entry Ledger & Payment Processing Platform

**FinCore** is a multi-service FinTech platform engineered across 15 incremental modules, combining a **Next.js 16** customer banking & compliance UI, a **Node.js/Express + PostgreSQL (Prisma)** double-entry ledger core, and a **Python FastAPI + NumPy/Pandas** exact decimal calculation and risk analytics microservice.

---

## System Architecture

```text
+-----------------------------------------------------------------------+
|                        Next.js 16 Frontend (:3000)                    |
|   Customer Wallet (/)   |   Compliance & Operations Console (/ops)    |
+-----------------------------------+-----------------------------------+
                                    | REST / JWT / Step-Up MFA / SSE
                                    v
+-----------------------------------------------------------------------+
|                   Node.js & Express Core API (:5000)                  |
|  - JWT + 4-Tier RBAC (CUSTOMER, AGENT, COMPLIANCE, FINANCE_ADMIN)     |
|  - Step-Up Transaction MFA (> ₹10,000)                                |
|  - Idempotent Async Payment Worker (Exponential Backoff + DLQ)        |
|  - Real-Time Server-Sent Events (SSE) Activity Hub                    |
|  - Automated Three-Way Ledger Reconciliation & CSV Audit Exporter     |
|  - OpenAPI 3.0 Swagger Portal (/api/docs)                             |
+--------------------+-------------------------------+------------------+
                     |                               |
                     v                               v
+------------------------------------+  +-------------------------------+
|  PostgreSQL 16 + Prisma + Redis 7  |  | Python FastAPI Engine (:8000) |
|  - Immutable Double-Entry Ledger   |  | - Exact Decimal Fee/EMI Math  |
|  - Zero-Sum SQL Triggers & Seeds   |  | - NumPy/Pandas Z-Score Fraud  |
|  - Distributed Cache & Queue State |  |   & Velocity Anomaly Detector 
+------------------------------------+  +-------------------------------+

# 1. Validate orchestration config
docker compose config -q

# 2. Build and launch PostgreSQL, Redis, Python Analytics, Node Backend & Next.js Frontend
docker compose up --build -d

# 3. Verify container health
docker compose ps

# Backend API, RBAC, Step-Up MFA & Reconciliation Integration Tests (6/6 passing)
cd backend && npm test

# Python Financial Precision & Anomaly Detection Tests (7/7 passing)
cd analytics-service && pytest -v

# Frontend Production Bundle Check
cd frontend && npm run build