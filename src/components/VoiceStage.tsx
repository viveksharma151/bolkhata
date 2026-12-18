import React, { useState } from 'react';
import { Mic, MicOff, Send, Square, Radio } from 'lucide-react';

interface VoiceStageProps {
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  handsFree: boolean;
  speechSupported: boolean;
  interimText: string;
  micError: string | null;
  onToggleMic: () => void;
  onStopSpeaking: () => void;
  onToggleHandsFree: () => void;
  onSubmitText: (text: string) => void;
}

const QUICK_PHRASES = [
  'Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya',
  'Raju ne 500 jama kiye',
  'Doodh khatam hone wala hai',
  'Nahi 2 nahi 3 kg tha',
  'Aaj ka hisaab batao',
];

export const VoiceStage: React.FC<VoiceStageProps> = ({
  isListening,
  isSpeaking,
  isProcessing,
  handsFree,
  speechSupported,
  interimText,
  micError,
  onToggleMic,
  onStopSpeaking,
  onToggleHandsFree,
  onSubmitText,
}) => {
  const [draft, setDraft] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSubmitText(trimmed);
    setDraft('');
  };

  return (
    <div className="rounded-2xl border border-[#E8E0D4] bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-col items-center text-center">
        {/* Status pill */}
        <div className="mb-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isListening
                ? 'bg-[#C2410C]/10 text-[#C2410C]'
                : isSpeaking
                ? 'bg-[#0F5C4A]/10 text-[#0F5C4A]'
                : isProcessing
                ? 'bg-[#B45309]/10 text-[#B45309]'
                : 'bg-[#F5EFE6] text-[#57534E]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isListening
                  ? 'animate-ping bg-[#C2410C]'
                  : isSpeaking
                  ? 'bg-[#0F5C4A]'
                  : isProcessing
                  ? 'animate-pulse bg-[#B45309]'
                  : 'bg-[#A8A29E]'
              }`}
            />
            {isListening
              ? 'Sun raha hoon... Boliye'
              : isSpeaking
              ? 'BolKhata bol raha hai...'
              : isProcessing
              ? 'Khata update ho raha hai...'
              : 'Mic dabakar boliye'}
          </span>

          <button
            onClick={onToggleHandsFree}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
              handsFree
                ? 'border-[#0F5C4A]/30 bg-[#0F5C4A]/10 text-[#0F5C4A]'
                : 'border-[#E8E0D4] bg-[#FBF8F3] text-[#78716C]'
            }`}
            title="Auto-reopen mic after BolKhata finishes speaking"
          >
            <Radio className="h-3 w-3" />
            Hands-Free {handsFree ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Central Mic Orb */}
        <div className="relative my-2 flex items-center justify-center">
          {isListening && (
            <span className="animate-pulse-ring absolute h-20 w-20 rounded-full bg-[#C2410C]/25" />
          )}
          <button
            onClick={isSpeaking ? onStopSpeaking : onToggleMic}
            disabled={!speechSupported && !isSpeaking}
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-md transition-all active:scale-95 ${
              isListening
                ? 'bg-[#C2410C] text-white ring-4 ring-[#C2410C]/20'
                : isSpeaking
                ? 'bg-[#B45309] text-white hover:bg-[#92400E]'
                : speechSupported
                ? 'bg-[#0F5C4A] text-white hover:bg-[#0B4739]'
                : 'cursor-not-allowed bg-[#D6D3D1] text-[#78716C]'
            }`}
            aria-label={isListening ? 'Stop listening' : isSpeaking ? 'Stop speaking' : 'Start listening'}
          >
            {isSpeaking ? (
              <Square className="h-7 w-7 fill-current" />
            ) : isListening ? (
              <div className="flex items-center gap-1">
                <span className="animate-eq-1 h-6 w-1 rounded-full bg-white" />
                <span className="animate-eq-2 h-8 w-1 rounded-full bg-white" />
                <span className="animate-eq-3 h-5 w-1 rounded-full bg-white" />
                <span className="animate-eq-4 h-7 w-1 rounded-full bg-white" />
              </div>
            ) : speechSupported ? (
              <Mic className="h-8 w-8" />
            ) : (
              <MicOff className="h-8 w-8" />
            )}
          </button>
        </div>

        {/* Interim live transcript */}
        <div className="mt-2 min-h-[24px] w-full">
          {interimText ? (
            <p className="text-sm font-medium italic text-[#0F5C4A]">"{interimText}"</p>
          ) : micError ? (
            <p className="text-xs font-medium text-[#C2410C]">{micError}</p>
          ) : !speechSupported ? (
            <p className="text-xs text-[#78716C]">
              Browser SpeechRecognition unsupported (use Chrome/Edge for mic, or type/tap below).
            </p>
          ) : (
            <p className="text-xs text-[#78716C]">
              Tip: Speak naturally in Hinglish — numbers, items, or corrections.
            </p>
          )}
        </div>
      </div>

      {/* Text / noisy-environment fallback input */}
      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type Hinglish command (e.g. Amit ka 200 jama karo)..."
          className="flex-1 rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0B4739]"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Quick demo chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            onClick={() => onSubmitText(phrase)}
            className="rounded-full border border-[#E8E0D4] bg-[#FBF8F3] px-2.5 py-1 text-[11px] font-medium text-[#57534E] transition hover:border-[#0F5C4A]/40 hover:bg-[#0F5C4A]/5 hover:text-[#0F5C4A]"
          >
            {phrase}
          </button>
        ))}
      </div>
    </div>
  );
};
