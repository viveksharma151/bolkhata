import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, History, Package, Terminal } from 'lucide-react';
import { createEmptyState, createSampleState } from './data/seed';
import { executeTurn } from './engine/dialogManager';
import { parseWithGemini } from './engine/geminiClient';
import { parseLocalHinglish } from './engine/localParser';
import { normalizeHinglish } from './engine/normalizer';
import {
  createSpeechRecognizer,
  getAvailableVoices,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
} from './engine/voice';
import {
  AppSettings,
  ChatMessage,
  Customer,
  KhataState,
  ParsedAction,
  TraceEntry,
} from './types/khata';
import { formatINR } from './utils/format';
import { loadKhataState, loadSettings, saveKhataState, saveSettings } from './utils/storage';
import { Header } from './components/Header';
import { VoiceStage } from './components/VoiceStage';
import { ChatTimeline } from './components/ChatTimeline';
import { LedgerPanel } from './components/LedgerPanel';
import { RestockPanel } from './components/RestockPanel';
import { HistoryExportPanel } from './components/HistoryExportPanel';
import { TracePanel } from './components/TracePanel';
import { SettingsModal } from './components/SettingsModal';
import { SummaryModal } from './components/SummaryModal';
import { WhatsAppModal } from './components/WhatsAppModal';

type RightTab = 'khata' | 'restock' | 'history' | 'trace';

export default function App() {
  const [state, setState] = useState<KhataState>(() => loadKhataState());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [activeTab, setActiveTab] = useState<RightTab>('khata');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [whatsAppCustomer, setWhatsAppCustomer] = useState<Customer | null>(null);

  const stateRef = useRef(state);
  const settingsRef = useRef(settings);
  const recognizerRef = useRef<ReturnType<typeof createSpeechRecognizer>>(null);
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  useEffect(() => {
    stateRef.current = state;
    saveKhataState(state);
  }, [state]);

  useEffect(() => {
    settingsRef.current = settings;
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const refreshVoices = () => setVoices(getAvailableVoices());
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }, []);

  const useGemini =
    (settings.engineMode === 'gemini' || settings.engineMode === 'auto') &&
    settings.geminiApiKey.trim().length > 0;

  const activeEngineLabel = useGemini ? 'Gemini + Local Fallback' : 'Local Hinglish Engine';

  const startListening = useCallback(() => {
    if (!speechSupported) return;
    stopSpeaking();
    setIsSpeaking(false);
    setMicError(null);

    try {
      recognizerRef.current?.abort();
    } catch {
      // ignore
    }

    const rec = createSpeechRecognizer(settingsRef.current.speechLang, {
      onStart: () => {
        setIsListening(true);
        setInterimText('');
      },
      onInterim: (text) => {
        setInterimText(text);
      },
      onFinal: (finalText) => {
        setInterimText('');
        void handleUserUtterance(finalText);
      },
      onError: (err) => {
        setIsListening(false);
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setMicError('Mic permission denied. Allow mic in browser or type below.');
        } else if (err === 'no-speech') {
          setMicError('Awaaz sunai nahi di — mic dabakar phir boliyega.');
        } else if (err !== 'aborted') {
          setMicError(`Speech error: ${err}`);
        }
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    recognizerRef.current = rec;
    try {
      rec?.start();
    } catch {
      setIsListening(false);
    }
  }, [speechSupported]);

  const stopListening = useCallback(() => {
    try {
      recognizerRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const handleToggleMic = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const handleUserUtterance = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      const current = stateRef.current;
      const cfg = settingsRef.current;
      const t0 = performance.now();

      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text: cleaned,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, userMsg],
      }));
      setIsProcessing(true);

      const normalizedText = normalizeHinglish(cleaned);
      let parsedActions: ParsedAction[] = [];
      let geminiReply: string | undefined;
      let engineUsed: TraceEntry['engineUsed'] = 'local';
      let errorMsg: string | undefined;

      const shouldTryGemini =
        (cfg.engineMode === 'gemini' || cfg.engineMode === 'auto') &&
        cfg.geminiApiKey.trim().length > 0;

      if (shouldTryGemini) {
        try {
          const res = await parseWithGemini(
            cleaned,
            cfg.geminiApiKey,
            cfg.geminiModel,
            cfg.shopName,
            current.customers,
            current.catalog,
            current.pending
          );
          parsedActions = res.actions;
          geminiReply = res.spokenReply;
          engineUsed = 'gemini';
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
          parsedActions = parseLocalHinglish(cleaned, current.customers, current.catalog);
          engineUsed = 'gemini-fallback-local';
        }
      } else {
        parsedActions = parseLocalHinglish(cleaned, current.customers, current.catalog);
        engineUsed = 'local';
      }

      const outcome = executeTurn(stateRef.current, cleaned, parsedActions, geminiReply);
      const latencyMs = Math.round(performance.now() - t0);

      const agentMsg: ChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'agent',
        text: outcome.spokenReply,
        timestamp: new Date().toISOString(),
        badges: outcome.badges,
        quickReplies: outcome.quickReplies,
        engineUsed,
      };

      const trace: TraceEntry = {
        id: `tr-${Date.now()}`,
        timestamp: new Date().toISOString(),
        engineUsed,
        latencyMs,
        rawTranscript: cleaned,
        normalizedText,
        parsedActions,
        spokenReply: outcome.spokenReply,
        error: errorMsg,
      };

      setState({
        ...outcome.nextState,
        messages: [...stateRef.current.messages, agentMsg],
        traces: [trace, ...stateRef.current.traces].slice(0, 40),
      });
      setIsProcessing(false);

      if (cfg.ttsEnabled) {
        setIsSpeaking(true);
        speakText(outcome.spokenReply, {
          rate: cfg.ttsRate,
          voiceURI: cfg.selectedVoiceURI,
          onStart: () => setIsSpeaking(true),
          onEnd: () => {
            setIsSpeaking(false);
            if (settingsRef.current.handsFree && speechSupported && outcome.nextState.pending) {
              // Auto-reopen mic when waiting on a quick clarification answer
              setTimeout(() => startListening(), 250);
            }
          },
        });
      }
    },
    [speechSupported, startListening]
  );

  // KPI calculations
  const totalPending = state.customers.reduce((s, c) => s + c.balance, 0);
  const activeTx = state.transactions.filter((t) => !t.undone);
  const totalJama = activeTx.filter((t) => t.type === 'payment').reduce((s, t) => s + t.amount, 0);
  const openRestockCount = state.restock.filter((r) => !r.ordered).length;

  const handleSettleCustomer = (customerId: string) => {
    const target = state.customers.find((c) => c.id === customerId);
    if (!target || target.balance <= 0) return;
    void handleUserUtterance(`${target.name} ne ${target.balance} jama kiye`);
  };

  const handleDeleteCustomer = (customerId: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== customerId),
    }));
  };

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#1C1917]">
      <Header
        settings={settings}
        activeEngineLabel={activeEngineLabel}
        onToggleLanguage={() =>
          setSettings((s) => ({
            ...s,
            speechLang: s.speechLang === 'en-IN' ? 'hi-IN' : 'en-IN',
          }))
        }
        onToggleTTS={() => setSettings((s) => ({ ...s, ttsEnabled: !s.ttsEnabled }))}
        onOpenSummary={() => setSummaryOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* Left Column: Voice Stage & Live Conversation */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          <VoiceStage
            isListening={isListening}
            isSpeaking={isSpeaking}
            isProcessing={isProcessing}
            handsFree={settings.handsFree}
            speechSupported={speechSupported}
            interimText={interimText}
            micError={micError}
            onToggleMic={handleToggleMic}
            onStopSpeaking={handleStopSpeaking}
            onToggleHandsFree={() => setSettings((s) => ({ ...s, handsFree: !s.handsFree }))}
            onSubmitText={(txt) => void handleUserUtterance(txt)}
          />

          <ChatTimeline
            messages={state.messages}
            onQuickReply={(txt) => void handleUserUtterance(txt)}
          />
        </section>

        {/* Right Column: Live Khata Outputs */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[#E8E0D4] bg-white p-3.5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#78716C]">
                Total Udhaar Baaki
              </p>
              <p className="font-mono-num mt-1 text-xl font-extrabold text-[#C2410C] sm:text-2xl">
                {formatINR(totalPending)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8E0D4] bg-white p-3.5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#78716C]">
                Total Jama
              </p>
              <p className="font-mono-num mt-1 text-xl font-extrabold text-[#0F5C4A] sm:text-2xl">
                {formatINR(totalJama)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8E0D4] bg-white p-3.5 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#78716C]">
                Restock Pending
              </p>
              <p className="font-mono-num mt-1 text-xl font-extrabold text-[#B45309] sm:text-2xl">
                {openRestockCount}
              </p>
            </div>
          </div>

          {/* Tabbed Workspace */}
          <div className="flex-1 rounded-2xl border border-[#E8E0D4] bg-white shadow-xs">
            <div className="flex border-b border-[#E8E0D4] px-3 pt-2">
              {(
                [
                  { id: 'khata', label: `Khata (${state.customers.length})`, icon: BookOpen },
                  { id: 'restock', label: `Restock (${openRestockCount})`, icon: Package },
                  { id: 'history', label: 'History & Export', icon: History },
                  { id: 'trace', label: 'Trace', icon: Terminal },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#0F5C4A] text-[#0F5C4A]'
                        : 'border-transparent text-[#78716C] hover:text-[#1C1917]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="p-4">
              {activeTab === 'khata' && (
                <LedgerPanel
                  customers={state.customers}
                  transactions={state.transactions}
                  onOpenWhatsApp={(c) => setWhatsAppCustomer(c)}
                  onSettleCustomer={handleSettleCustomer}
                  onDeleteCustomer={handleDeleteCustomer}
                />
              )}

              {activeTab === 'restock' && (
                <RestockPanel
                  items={state.restock}
                  shopName={settings.shopName}
                  onToggleOrdered={(id) =>
                    setState((prev) => ({
                      ...prev,
                      restock: prev.restock.map((r) =>
                        r.id === id ? { ...r, ordered: !r.ordered } : r
                      ),
                    }))
                  }
                  onDelete={(id) =>
                    setState((prev) => ({
                      ...prev,
                      restock: prev.restock.filter((r) => r.id !== id),
                    }))
                  }
                  onAddManual={(item, qtyNote, urgent) =>
                    setState((prev) => ({
                      ...prev,
                      restock: [
                        {
                          id: `rst-${Date.now()}`,
                          item,
                          qtyNote,
                          urgent,
                          ordered: false,
                          addedAt: new Date().toISOString(),
                        },
                        ...prev.restock,
                      ],
                    }))
                  }
                />
              )}

              {activeTab === 'history' && (
                <HistoryExportPanel
                  state={state}
                  onUndoLast={() => void handleUserUtterance('undo karo')}
                  onOpenSummary={() => setSummaryOpen(true)}
                />
              )}

              {activeTab === 'trace' && <TracePanel traces={state.traces} />}
            </div>
          </div>
        </section>
      </main>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        voices={voices}
        onClose={() => setSettingsOpen(false)}
        onChange={setSettings}
        onLoadSampleData={() => setState(createSampleState())}
        onResetEmpty={() => setState(createEmptyState())}
      />

      <SummaryModal
        open={summaryOpen}
        shopName={settings.shopName}
        state={state}
        onClose={() => setSummaryOpen(false)}
      />

      <WhatsAppModal
        customer={whatsAppCustomer}
        shopName={settings.shopName}
        onClose={() => setWhatsAppCustomer(null)}
      />
    </div>
  );
}
