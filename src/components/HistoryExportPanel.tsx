import React from 'react';
import { Download, FileJson, Printer, RotateCcw } from 'lucide-react';
import { KhataState } from '../types/khata';
import { downloadFile, exportTransactionsCSV, formatDateTime, formatINR } from '../utils/format';

interface HistoryExportPanelProps {
  state: KhataState;
  onUndoLast: () => void;
  onOpenSummary: () => void;
}

export const HistoryExportPanel: React.FC<HistoryExportPanelProps> = ({
  state,
  onUndoLast,
  onOpenSummary,
}) => {
  const handleExportJSON = () => {
    downloadFile(
      `bolkhata-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => exportTransactionsCSV(state.transactions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F5EFE6]"
          >
            <Download className="h-3.5 w-3.5 text-[#0F5C4A]" />
            Export CSV
          </button>
          <button
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F5EFE6]"
          >
            <FileJson className="h-3.5 w-3.5 text-[#0F5C4A]" />
            Export JSON
          </button>
          <button
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F5EFE6]"
          >
            <Printer className="h-3.5 w-3.5 text-[#0F5C4A]" />
            Print Hisaab
          </button>
        </div>

        <button
          onClick={onUndoLast}
          className="inline-flex items-center gap-1 rounded-lg border border-[#C2410C]/25 bg-[#C2410C]/5 px-2.5 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C]/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Undo Last
        </button>
      </div>

      {state.transactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E0D4] p-8 text-center text-sm text-[#78716C]">
          Abhi tak koi transaction nahi hai.
        </div>
      ) : (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {state.transactions.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border p-3 text-xs ${
                t.undone
                  ? 'border-[#E8E0D4] bg-stone-50 opacity-55 line-through'
                  : 'border-[#E8E0D4] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1C1917]">
                  {t.customerName}{' '}
                  <span className="font-normal text-[#78716C]">
                    • {t.type === 'udhaar' ? 'Udhaar' : 'Jama'}
                  </span>
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    t.type === 'udhaar' ? 'text-[#C2410C]' : 'text-[#0F5C4A]'
                  }`}
                >
                  {t.type === 'udhaar' ? '+' : '-'}
                  {formatINR(t.amount)}
                </span>
              </div>
              <p className="mt-1 text-[#57534E]">{t.note}</p>
              <p className="mt-1 text-[10px] text-[#A8A29E]">
                {formatDateTime(t.timestamp)} • Heard: "{t.rawTranscript}"
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
