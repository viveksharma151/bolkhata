import React from 'react';
import { BookOpenCheck, FileText, Settings, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { AppSettings } from '../types/khata';

interface HeaderProps {
  settings: AppSettings;
  activeEngineLabel: string;
  onToggleLanguage: () => void;
  onToggleTTS: () => void;
  onOpenSummary: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  activeEngineLabel,
  onToggleLanguage,
  onToggleTTS,
  onOpenSummary,
  onOpenSettings,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E8E0D4] bg-[#FBF8F3]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F5C4A] text-white shadow-sm">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-[#1C1917] sm:text-xl">
                BolKhata
              </h1>
              <span className="hidden rounded-full border border-[#0F5C4A]/25 bg-[#0F5C4A]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F5C4A] sm:inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                {activeEngineLabel}
              </span>
            </div>
            <p className="text-xs text-[#78716C]">{settings.shopName} • Bolo, aur khata likh jaayega</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleLanguage}
            className="rounded-lg border border-[#E8E0D4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#44403C] shadow-xs transition hover:border-[#0F5C4A]/40 hover:text-[#0F5C4A]"
            title="Switch speech recognition language"
          >
            {settings.speechLang === 'en-IN' ? 'Hinglish (en-IN)' : 'Hindi (hi-IN)'}
          </button>

          <button
            onClick={onToggleTTS}
            className={`rounded-lg border p-2 transition ${
              settings.ttsEnabled
                ? 'border-[#0F5C4A]/30 bg-[#0F5C4A]/10 text-[#0F5C4A]'
                : 'border-[#E8E0D4] bg-white text-[#78716C]'
            }`}
            title={settings.ttsEnabled ? 'Voice reply ON' : 'Voice reply MUTED'}
          >
            {settings.ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            onClick={onOpenSummary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] shadow-xs transition hover:bg-[#F5EFE6]"
          >
            <FileText className="h-3.5 w-3.5 text-[#0F5C4A]" />
            <span className="hidden sm:inline">Day Hisaab</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="rounded-lg border border-[#E8E0D4] bg-white p-2 text-[#44403C] shadow-xs transition hover:bg-[#F5EFE6]"
            title="Settings & API Key"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
