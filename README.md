# BolKhata — Voice Udhaar & Restock Agent

> **"Bolo, aur khata likh jaayega."**  
> Built for the **Comsync Forward Deployed Engineering Intern** task (**Option 1: Voice Agent**).

A hands-free **Hinglish voice agent** for neighborhood Indian kirana shopkeepers whose hands are busy weighing grain, packing items, or counting cash. Speak naturally in Hinglish — BolKhata holds a real multi-turn spoken conversation, resolves ambiguous names and missing prices, updates a live **udhaar ledger** and **restock order list**, and generates ready-to-send **WhatsApp reminders**, **CSV/JSON exports**, and a **printable daily hisaab**.

## What Makes It Useful (Not Just a Chat Demo)
- **Hands-free Hinglish voice loop**: Web Speech API (`en-IN` / `hi-IN`) + Indian voice TTS with auto-reopen on clarification questions and tap-to-interrupt barge-in.
- **Hybrid NLU Engine**:
  - **Zero-key Local Hinglish Engine** (default): runs offline with zero setup, deterministic number/unit normalization (`ek/do/aadha/kilo/thaili/cheeni`), and multi-intent parsing.
  - **Optional Gemini API Mode (BYO Key)**: paste a free Google AI Studio key in Settings to use `gemini-2.5-flash` with strict JSON structured output (`src/prompts/systemPrompt.ts`). Automatically falls back to the Local Engine if the API fails, logging the exact reason in the **Trace** tab.
- **Real multi-turn dialog edge cases**:
  - **Customer disambiguation**: *"Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya"* → pauses and asks *"Kaunse Sharma ji — Rahul Sharma ya Amit Sharma?"*
  - **Missing price clarification**: asks for the rate instead of hallucinating a price for unknown items.
  - **Inline corrections & undo**: *"nahi 2 nahi 3 kg tha"* or *"undo karo"*.
  - **Multi-intent utterances**: *"Raju ka 500 jama karo aur doodh khatam hone wala hai"*.
- **Useful outputs at the end**:
  - Live **Udhaar Ledger** with expandable item history & **1-click WhatsApp payment reminder** (`wa.me` + editable Hinglish message).
  - **Restock List** with urgency badges & **1-click Copy Distributor WhatsApp Order**.
  - **Exports**: CSV ledger, JSON session backup, and printable **Daily Hisaab**.
  - **FDE Debug Trace tab**: inspect `Raw → Normalized → Parsed JSON → Latency → Fallback Error` for every turn.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL in **Chrome or Edge** (best Web Speech API support).

### Verify Build & Engine Tests
```bash
npm run test:engine
npm run build
```

## Architecture
```text
Mic / Text Input
   │
   ▼
normalizer.ts (Hinglish numerals, units & ASR slip cleanup)
   │
   ├──► geminiClient.ts (Optional BYO Gemini Flash JSON parser)
   │         └─ on error / no key ─► fallback
   └──► localParser.ts (Deterministic multi-intent Hinglish parser)
   │
   ▼
dialogManager.ts (Stateful turns: disambiguation, missing price, undo, corrections)
   │
   ├──► Live Khata Ledger, Restock List & localStorage
   ├──► Trace Panel (raw, normalized, parsed JSON, latency)
   └──► SpeechSynthesis TTS (concise Hinglish reply)
```

## Project Structure
- `src/engine/normalizer.ts` — Hinglish number words (`ek`, `do`, `aadha`), units, and ASR typo cleanup
- `src/engine/localParser.ts` — Zero-key multi-intent parser
- `src/engine/geminiClient.ts` — Optional Gemini REST client with strict JSON output
- `src/engine/dialogManager.ts` — Stateful transaction & clarification manager
- `src/engine/voice.ts` — Browser SpeechRecognition & SpeechSynthesis wrapper
- `src/prompts/systemPrompt.ts` & `prompts/bolkhata_system_prompt.md` — Exact system prompt & schema
- `src/components/` — Voice stage, conversation timeline, ledger, restock, history/export, trace, and modals
- `SUBMISSION_NOTE.md` — Concise write-up template & interview prep notes
