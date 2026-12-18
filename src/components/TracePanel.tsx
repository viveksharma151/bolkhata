import React from 'react';
import { TraceEntry } from '../types/khata';
import { formatTime } from '../utils/format';

interface TracePanelProps {
  traces: TraceEntry[];
}

export const TracePanel: React.FC<TracePanelProps> = ({ traces }) => {
  if (traces.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#E8E0D4] p-8 text-center text-sm text-[#78716C]">
        Speak or type a command to inspect the live NLU pipeline (Raw → Normalized → Parsed JSON → Reply).
      </div>
    );
  }

  return (
    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
      {traces.map((tr) => (
        <div
          key={tr.id}
          className="rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] p-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-[#0F5C4A]/10 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[#0F5C4A]">
              {tr.engineUsed} • {tr.latencyMs}ms
            </span>
            <span className="text-[11px] text-[#78716C]">{formatTime(tr.timestamp)}</span>
          </div>

          <div className="mt-2 space-y-1">
            <p>
              <span className="font-semibold text-[#57534E]">Raw:</span> "{tr.rawTranscript}"
            </p>
            <p>
              <span className="font-semibold text-[#57534E]">Normalized:</span> "{tr.normalizedText}"
            </p>
            {tr.error && (
              <p className="rounded bg-[#C2410C]/10 px-2 py-1 text-[#C2410C]">
                Fallback reason: {tr.error}
              </p>
            )}
          </div>

          <pre className="mt-2 overflow-x-auto rounded-lg bg-[#1C1917] p-2.5 font-mono-num text-[11px] text-emerald-300">
            {JSON.stringify(tr.parsedActions, null, 2)}
          </pre>
        </div>
      ))}
    </div>
  );
};
