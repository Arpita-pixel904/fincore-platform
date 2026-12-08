import { WalletAccount } from '@/types/finance';
import { ShieldCheck, Clock, Wallet } from 'lucide-react';

export function BalanceCard({ wallet }: { wallet: WalletAccount }) {
  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: wallet.currency,
    }).format(val);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-sm">
          <span>Available Balance</span>
          <Wallet className="h-4 w-4 text-emerald-600" />
        </div>
        <p className="mt-2 text-3xl font-bold text-slate-900">
          {formatCurrency(wallet.availableBalance)}
        </p>
        <p className="mt-1 text-xs text-slate-500">Account: {wallet.accountNumber}</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-sm">
          <span>Held / Pending Funds</span>
          <Clock className="h-4 w-4 text-amber-500" />
        </div>
        <p className="mt-2 text-3xl font-bold text-amber-600">
          {formatCurrency(wallet.heldBalance)}
        </p>
        <p className="mt-1 text-xs text-slate-500">Reserved for unsettled authorizations</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between text-slate-500 text-sm">
          <span>Ledger Status</span>
          <ShieldCheck className="h-4 w-4 text-blue-600" />
        </div>
        <p className="mt-2 text-2xl font-semibold text-emerald-700">{wallet.status}</p>
        <p className="mt-1 text-xs text-slate-500">Double-entry audit active</p>
      </div>
    </div>
  );
}