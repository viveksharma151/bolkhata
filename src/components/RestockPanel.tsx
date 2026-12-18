import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { RestockItem } from '../types/khata';
import { buildDistributorWhatsAppMessage } from '../utils/format';

interface RestockPanelProps {
  items: RestockItem[];
  shopName: string;
  onToggleOrdered: (id: string) => void;
  onDelete: (id: string) => void;
  onAddManual: (item: string, qtyNote: string, urgent: boolean) => void;
}

export const RestockPanel: React.FC<RestockPanelProps> = ({
  items,
  shopName,
  onToggleOrdered,
  onDelete,
  onAddManual,
}) => {
  const [newItem, setNewItem] = useState('');
  const [newQty, setNewQty] = useState('');
  const [copied, setCopied] = useState(false);

  const openCount = items.filter((i) => !i.ordered).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    onAddManual(newItem.trim(), newQty.trim() || '1 pack', false);
    setNewItem('');
    setNewQty('');
  };

  const handleCopyOrder = async () => {
    const msg = buildDistributorWhatsAppMessage(items, shopName);
    await navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#78716C]">
          {openCount} items pending for wholesaler order
        </p>
        {openCount > 0 && (
          <button
            onClick={handleCopyOrder}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F5C4A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0B4739]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Order!' : 'Copy WhatsApp Order'}
          </button>
        )}
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Item (e.g. Amul Butter)"
          className="flex-1 rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-1.5 text-sm focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
        />
        <input
          type="text"
          value={newQty}
          onChange={(e) => setNewQty(e.target.value)}
          placeholder="Qty (e.g. 2 box)"
          className="w-28 rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-1.5 text-sm focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl border border-[#E8E0D4] bg-white px-3 py-1.5 text-[#0F5C4A] hover:bg-[#F5EFE6]"
          title="Add item"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E0D4] p-8 text-center text-sm text-[#78716C]">
          Restock list khaali hai. Boliye: "Doodh khatam hone wala hai".
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((r) => (
            <div
              key={r.id}
              className={`flex items-center justify-between rounded-xl border p-3 transition ${
                r.ordered
                  ? 'border-[#E8E0D4] bg-[#FBF8F3]/40 opacity-60'
                  : 'border-[#E8E0D4] bg-white'
              }`}
            >
              <label className="flex flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={r.ordered}
                  onChange={() => onToggleOrdered(r.id)}
                  className="h-4 w-4 rounded border-[#D6CFC2] accent-[#0F5C4A]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${r.ordered ? 'line-through' : ''}`}>
                      {r.item}
                    </span>
                    {r.urgent && !r.ordered && (
                      <span className="rounded-full bg-[#C2410C]/10 px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                        URGENT
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#78716C]">{r.qtyNote}</p>
                </div>
              </label>

              <button
                onClick={() => onDelete(r.id)}
                className="p-1.5 text-[#A8A29E] hover:text-[#C2410C]"
                title="Remove"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
