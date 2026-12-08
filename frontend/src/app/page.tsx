'use client';

import { useState } from 'react';
import { initialWallet, initialBeneficiaries, initialTransactions } from '@/data/mockFinance';
import { BalanceCard } from '@/components/BalanceCard';
import { LedgerTransaction, Beneficiary } from '@/types/finance';
import { ArrowUpRight, PlusCircle, FileText } from 'lucide-react';

export default function DashboardPage() {
  const [wallet, setWallet] = useState(initialWallet);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>(initialBeneficiaries);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>(initialTransactions);

  // Transfer state
  const [selectedBenId, setSelectedBenId] = useState(beneficiaries[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL');
  const [error, setError] = useState('');

  // Beneficiary modal/form state
  const [newBenName, setNewBenName] = useState('');
  const [newBenAcc, setNewBenAcc] = useState('');
  const [newBenBank, setNewBenBank] = useState('');

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numAmount = Number(amount);

    if (!numAmount || numAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (numAmount > wallet.availableBalance) {
      setError('Insufficient available balance.');
      return;
    }

    const recipient = beneficiaries.find((b) => b.id === selectedBenId);
    if (!recipient) return;

    const updatedBalance = Number((wallet.availableBalance - numAmount).toFixed(2));
    const newTx: LedgerTransaction = {
      id: `tx_${Date.now()}`,
      referenceId: `REF-${Date.now().toString().slice(-8)}`,
      date: new Date().toISOString(),
      description: note.trim() || 'Fund Transfer',
      counterparty: recipient.name,
      type: 'DEBIT',
      status: 'SETTLED',
      amount: numAmount,
      balanceAfter: updatedBalance,
    };

    setWallet({ ...wallet, availableBalance: updatedBalance });
    setTransactions([newTx, ...transactions]);
    setAmount('');
    setNote('');
  };

  const handleAddBeneficiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBenName || !newBenAcc || !newBenBank) return;

    const added: Beneficiary = {
      id: `ben_${Date.now()}`,
      name: newBenName,
      accountNumber: newBenAcc,
      bankName: newBenBank,
      ifscOrRouting: 'FINC0000999',
      verified: true,
    };

    setBeneficiaries([...beneficiaries, added]);
    setSelectedBenId(added.id);
    setNewBenName('');
    setNewBenAcc('');
    setNewBenBank('');
  };

  const filteredTx = transactions.filter((tx) =>
    filter === 'ALL' ? true : tx.type === filter
  );

  const totalInflow = transactions
    .filter((t) => t.type === 'CREDIT')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalOutflow = transactions
    .filter((t) => t.type === 'DEBIT')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">FinCore Customer Portal</h1>
            <p className="text-sm text-slate-500">
              Real-time wallet balances, transfers, beneficiaries & ledger statements
            </p>
          </div>
          <div className="flex gap-3 text-sm">
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800">
              Total Inflow: <strong>₹{totalInflow.toLocaleString('en-IN')}</strong>
            </div>
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">
              Total Outflow: <strong>₹{totalOutflow.toLocaleString('en-IN')}</strong>
            </div>
          </div>
        </header>

        {/* Balances */}
        <BalanceCard wallet={wallet} />

        {/* Transfer + Beneficiaries Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Transfer */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <ArrowUpRight className="h-5 w-5 text-blue-600" /> Initiate Transfer
            </h2>
            <form onSubmit={handleTransfer} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Beneficiary</label>
                <select
                  value={selectedBenId}
                  onChange={(e) => setSelectedBenId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.accountNumber} - {b.bankName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Amount (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Payment Memo</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Invoice #402 settlement"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {error && <p className="text-sm text-rose-600 font-medium">{error}</p>}

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition"
              >
                Send Payment
              </button>
            </form>
          </section>

          {/* Add Beneficiary */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-600" /> Beneficiary Management
            </h2>
            <form onSubmit={handleAddBeneficiary} className="mt-4 space-y-3">
              <input
                type="text"
                placeholder="Recipient Full Name"
                value={newBenName}
                onChange={(e) => setNewBenName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Account Number"
                  value={newBenAcc}
                  onChange={(e) => setNewBenAcc(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={newBenBank}
                  onChange={(e) => setNewBenBank(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Save Beneficiary
              </button>
            </form>

            <div className="mt-5 border-t pt-4 space-y-2 max-h-40 overflow-y-auto">
              {beneficiaries.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-slate-500">
                      {b.bankName} • {b.accountNumber}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    Verified
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Ledger Statement Table */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <FileText className="h-5 w-5 text-slate-700" /> Account Ledger Statement
            </h2>
            <div className="flex gap-2">
              {(['ALL', 'CREDIT', 'DEBIT'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    filter === tab
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-2">Reference</th>
                  <th className="py-3 px-2">Counterparty & Memo</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Amount</th>
                  <th className="py-3 px-2 text-right">Running Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="py-3 px-2 font-mono text-xs text-slate-600">
                      {tx.referenceId}
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-medium text-slate-900">{tx.counterparty}</p>
                      <p className="text-xs text-slate-500">{tx.description}</p>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          tx.status === 'SETTLED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-semibold ${
                        tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'CREDIT' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-slate-600">
                      ₹{tx.balanceAfter.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}