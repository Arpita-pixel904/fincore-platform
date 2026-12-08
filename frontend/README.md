# FinCore — Digital Wallet, Ledger & Payment Processing Platform

FinCore is a full-stack FinTech platform built across 15 modular assessments, covering customer banking portals, double-entry ledger accounting, idempotent transfers, risk analytics, and containerized microservices.

---

## Assessment 01: Financial Customer Frontend

### Overview
A responsive customer digital banking dashboard built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS** that enables users to monitor balances, initiate transfers, manage verified beneficiaries, and filter ledger statements.

### Key Features Implemented
- **Account & Wallet Summary:** Real-time display of Available Balance (`INR`), Held/Pending Funds, Account Number, and Ledger Status.
- **Fund Transfer Flow:** Interactive transfer form with beneficiary selection, balance validation, payment memo, and instant ledger update.
- **Beneficiary Management:** Add, verify, and view saved bank recipients with account and IFSC/routing details.
- **Account Ledger & Financial Reports:** Filterable transaction table (`ALL`, `CREDIT`, `DEBIT`) showing reference IDs, status badges (`SETTLED` / `PENDING`), running balances, and total inflow/outflow metrics.

### Tech Stack
- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons & Validation:** Lucide React, Zod

### Project Structure
```text
fincore-platform/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   └── page.tsx           # Main FinCore Customer Portal
│   │   ├── components/
│   │   │   └── BalanceCard.tsx    # Wallet & Ledger summary cards
│   │   ├── data/
│   │   │   └── mockFinance.ts     # Initial wallet, beneficiaries & transactions
│   │   └── types/
│   │       └── finance.ts         # TypeScript financial interfaces
│   └── package.json
├── .gitignore
└── README.md

### Local setup and instruction
cd frontend
npm install
npm run dev