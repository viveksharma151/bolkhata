import React from 'react';
import { RotateCcw, Sparkles, Trash2, X } from 'lucide-react';
import { AppSettings, EngineMode } from '../types/khata';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  voices: SpeechSynthesisVoice[];
  onClose: () => void;
  onChange: (next: AppSettings) => void;
  onLoadSampleData: () => void;
  onResetEmpty: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  voices,
  onClose,
  onChange,
  onLoadSampleData,
  onResetEmpty,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E8E0D4] bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E0D4] pb-3">
          <h3 className="font-display text-base font-bold text-[#1C1917]">
            BolKhata Settings
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 text-[#78716C] hover:bg-[#F5EFE6]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">Shop Name</label>
            <input
              type="text"
              value={settings.shopName}
              onChange={(e) => onChange({ ...settings, shopName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-2 focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E]">NLU Engine Mode</label>
            <select
              value={settings.engineMode}
              onChange={(e) => onChange({ ...settings, engineMode: e.target.value as EngineMode })}
              className="mt-1 w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-2 focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
            >
              <option value="auto">Auto (Use Gemini if API Key set, else Local Engine)</option>
              <option value="local">Local Hinglish Engine Only (Zero-key, offline)</option>
              <option value="gemini">Gemini API (with automatic Local fallback)</option>
            </select>
          </div>

          <div className="rounded-xl border border-[#0F5C4A]/20 bg-[#0F5C4A]/5 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F5C4A]">
              <Sparkles className="h-4 w-4" />
              Optional Gemini API Key (Stored only in your browser)
            </div>
            <div>
              <input
                type="password"
                value={settings.geminiApiKey}
                onChange={(e) => onChange({ ...settings, geminiApiKey: e.target.value })}
                placeholder="AIzaSy... (leave blank for zero-key Local Engine)"
                className="w-full rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs focus:border-[#0F5C4A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#57534E]">Gemini Model</label>
              <input
                type="text"
                value={settings.geminiModel}
                onChange={(e) => onChange({ ...settings, geminiModel: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs font-mono-num focus:border-[#0F5C4A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#57534E]">TTS Voice</label>
              <select
                value={settings.selectedVoiceURI}
                onChange={(e) => onChange({ ...settings, selectedVoiceURI: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-2 text-xs focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
              >
                <option value="">Auto (Prefer Indian English / Hindi)</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E]">
                Speech Speed ({settings.ttsRate.toFixed(2)}x)
              </label>
              <input
                type="range"
                min="0.8"
                max="1.4"
                step="0.05"
                value={settings.ttsRate}
                onChange={(e) => onChange({ ...settings, ttsRate: parseFloat(e.target.value) })}
                className="mt-3 w-full accent-[#0F5C4A]"
              />
            </div>
          </div>

          <div className="border-t border-[#E8E0D4] pt-4">
            <p className="mb-2 text-xs font-semibold text-[#57534E]">Demo & Data Controls</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  onLoadSampleData();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F5EFE6]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#0F5C4A]" />
                Load Sample Kirana Data
              </button>
              <button
                onClick={() => {
                  onResetEmpty();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C2410C]/25 bg-[#C2410C]/5 px-3 py-2 text-xs font-semibold text-[#C2410C] hover:bg-[#C2410C]/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Empty Shop
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#0F5C4A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0B4739]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
