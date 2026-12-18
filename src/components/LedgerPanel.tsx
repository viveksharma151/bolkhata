import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MessageCircle, Search, CheckCircle2, Trash2 } from 'lucide-react';
import { Customer, Transaction } from '../types/khata';
import { formatDateTime, formatINR } from '../utils/format';

interface LedgerPanelProps {
  customers: Customer[];
  transactions: Transaction[];
  onOpenWhatsApp: (customer: Customer) => void;
  onSettleCustomer: (customerId: string) => void;
  onDeleteCustomer: (customerId: string) => void;
}

export const LedgerPanel: React.FC<LedgerPanelProps> = ({
  customers,
  transactions,
  onOpenWhatsApp,
  onSettleCustomer,
  onDeleteCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = [...customers]
    .filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.balance - a.balance);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer..."
          className="w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
        />
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E0D4] p-8 text-center text-sm text-[#78716C]">
          Koi customer nahi mila. Mic dabakar boliye: "Raju ne 2 kg chini udhaar liya".
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((c) => {
            const isOpen = expandedId === c.id;
            const custTx = transactions.filter((t) => t.customerId === c.id && !t.undone);

            return (
              <div
                key={c.id}
                className="overflow-hidden rounded-xl border border-[#E8E0D4] bg-[#FBF8F3]/60 transition hover:border-[#D6CFC2]"
              >
                <div className="flex items-center justify-between gap-3 p-3.5">
                  <button
                    onClick={() => setExpandedId(isOpen ? null : c.id)}
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F5C4A]/10 text-xs font-bold text-[#0F5C4A]">
                      {c.name
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1C1917]">{c.name}</p>
                      <p className="text-[11px] text-[#78716C]">
                        {custTx.length} entries • Updated {formatDateTime(c.updatedAt)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        c.balance > 0 ? 'text-[#C2410C]' : 'text-[#0F5C4A]'
                      }`}
                    >
                      {c.balance > 0 ? formatINR(c.balance) : 'Clear ₹0'}
                    </span>

                    {c.balance > 0 && (
                      <>
                        <button
                          onClick={() => onOpenWhatsApp(c)}
                          className="rounded-lg border border-[#0F5C4A]/25 bg-white p-1.5 text-[#0F5C4A] transition hover:bg-[#0F5C4A] hover:text-white"
                          title="Send WhatsApp Udhaar Reminder"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onSettleCustomer(c.id)}
                          className="rounded-lg border border-[#E8E0D4] bg-white p-1.5 text-[#57534E] transition hover:border-[#0F5C4A] hover:text-[#0F5C4A]"
                          title="Mark full amount paid"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => setExpandedId(isOpen ? null : c.id)}
                      className="p-1 text-[#78716C] hover:text-[#1C1917]"
                    >
                      {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-[#E8E0D4] bg-white px-3.5 py-2.5">
                    {custTx.length === 0 ? (
                      <p className="text-xs text-[#78716C]">No active transactions.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {custTx.slice(0, 6).map((t) => (
                          <li
                            key={t.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-[#44403C]">
                              <span className="font-medium">
                                {t.type === 'udhaar' ? 'Udhaar' : 'Jama'}
                              </span>{' '}
                              — {t.note}
                            </span>
                            <span
                              className={`font-mono-num font-semibold ${
                                t.type === 'udhaar' ? 'text-[#C2410C]' : 'text-[#0F5C4A]'
                              }`}
                            >
                              {t.type === 'udhaar' ? '+' : '-'}
                              {formatINR(t.amount)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2.5 flex justify-end border-t border-[#F5EFE6] pt-2">
                      <button
                        onClick={() => onDeleteCustomer(c.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A8A29E] hover:text-[#C2410C]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove Customer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
