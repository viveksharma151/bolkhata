import React from 'react';
import { Printer, X } from 'lucide-react';
import { KhataState } from '../types/khata';
import { formatINR } from '../utils/format';

interface SummaryModalProps {
  open: boolean;
  shopName: string;
  state: KhataState;
  onClose: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  open,
  shopName,
  state,
  onClose,
}) => {
  if (!open) return null;

  const activeTx = state.transactions.filter((t) => !t.undone);
  const totalUdhaar = activeTx
    .filter((t) => t.type === 'udhaar')
    .reduce((s, t) => s + t.amount, 0);
  const totalJama = activeTx
    .filter((t) => t.type === 'payment')
    .reduce((s, t) => s + t.amount, 0);
  const totalOutstanding = state.customers.reduce((s, c) => s + c.balance, 0);
  const pendingDebtors = [...state.customers]
    .filter((c) => c.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const openRestock = state.restock.filter((r) => !r.ordered);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E8E0D4] bg-white p-6 shadow-xl">
        <div className="no-print flex items-center justify-between border-b border-[#E8E0D4] pb-3">
          <h3 className="font-display text-base font-bold text-[#1C1917]">
            Daily Hisaab Summary
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5C4A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B4739]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="rounded-lg p-1 text-[#78716C] hover:bg-[#F5EFE6]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="text-center">
            <h2 className="font-display text-lg font-bold text-[#1C1917]">{shopName}</h2>
            <p className="text-xs text-[#78716C]">
              BolKhata Daily Report • {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] p-3 text-center">
              <p className="text-[11px] font-medium text-[#78716C]">Total Pending</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#C2410C]">
                {formatINR(totalOutstanding)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] p-3 text-center">
              <p className="text-[11px] font-medium text-[#78716C]">Udhaar Logged</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#1C1917]">
                {formatINR(totalUdhaar)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] p-3 text-center">
              <p className="text-[11px] font-medium text-[#78716C]">Jama Collected</p>
              <p className="font-mono-num mt-1 text-base font-bold text-[#0F5C4A]">
                {formatINR(totalJama)}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Pending Udhaar ({pendingDebtors.length})
            </h4>
            <div className="divide-y divide-[#E8E0D4] rounded-xl border border-[#E8E0D4]">
              {pendingDebtors.length === 0 ? (
                <p className="p-3 text-xs text-[#78716C]">Koi udhaar baaki nahi hai.</p>
              ) : (
                pendingDebtors.map((c) => (
                  <div key={c.id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                    <span className="font-medium">{c.name}</span>
                    <span className="font-mono-num font-bold text-[#C2410C]">
                      {formatINR(c.balance)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#78716C]">
              Restock Order ({openRestock.length})
            </h4>
            <div className="rounded-xl border border-[#E8E0D4] p-3 text-xs">
              {openRestock.length === 0 ? (
                <p className="text-[#78716C]">Koi pending restock item nahi hai.</p>
              ) : (
                <ul className="list-disc space-y-1 pl-4">
                  {openRestock.map((r) => (
                    <li key={r.id}>
                      <span className="font-semibold">{r.item}</span> — {r.qtyNote}
                      {r.urgent ? ' (URGENT)' : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
