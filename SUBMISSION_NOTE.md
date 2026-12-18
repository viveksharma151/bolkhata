# BolKhata — Submission Note

## 1. Who it is for, and why I picked this use case
BolKhata is built for neighborhood Indian kirana shopkeepers who still run daily **udhaar** (credit) and restock notes on paper while juggling customers, weighing grain, and handling cash. Typing into an app is slow when your hands are busy; speaking a short Hinglish sentence (*"Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya"*) is natural. Unlike a generic chatbot, every conversation mutates a real ledger, builds a distributor restock order, and ends with ready-to-send WhatsApp reminders and CSV/print exports.

## 2. What broke, and what I did about it
- **Ambiguous surnames (`Sharma ji`)**: Two customers in the sample ledger share a surname (`Rahul Sharma` and `Amit Sharma`). Instead of guessing the wrong account, `dialogManager.ts` holds a `PendingDisambiguation` state, asks aloud which customer, and auto-reopens the mic in hands-free mode.
- **Browser ASR quirks in Hinglish**: Web Speech API often transcribes *"Sharma ji"* as *"sharma g"*, *"Parle-G"* as *"parle jee"*, and *"cheeni/dudh/aata"* inconsistently. Added `src/engine/normalizer.ts` to standardize number words, units, and common phonetic slips before parsing.
- **API key & network fragility**: Demoing a voice agent with a live LLM can stall on rate limits or missing keys. Made BolKhata **hybrid**: zero-key Local Hinglish Engine by default, optional BYO Gemini Flash key in Settings, and automatic fallback to the local parser with the exact error surfaced in the **Trace** tab.
- **No mic / non-Chrome browsers**: Added a clear fallback message, editable text box, and 1-click Hinglish test chips so anyone can try it even without SpeechRecognition.

## 3. What the other person said or did when they tried it
> **TODO (Fill this in honestly after testing with 1 real person — friend, family member, or local shopkeeper):**  
> - Who tried it: `[e.g., cousin / local kirana uncle]`  
> - What they tried saying: `[exact sentence they spoke]`  
> - What worked / what confused them: `[honest note]`  
> - What I tweaked (or would tweak) based on watching them: `[honest note]`

## 4. What I would build next if I had one more week
- **Voice catalog learning**: when the shopkeeper answers a missing-price question once, save that item and rate permanently into their custom price book.
- **Server-side Hinglish ASR (Whisper / Sarvam / Deepgram)** for noisy shop environments, replacing browser Web Speech API which struggles with background traffic and overlapping voices.
- **Real backend + phone/WhatsApp Business sync** so ledger backups aren't trapped in a single browser's `localStorage`, plus multi-device sync across family members running the counter.
- **Audio barge-in / VAD**: true duplex interruption while TTS is speaking instead of tap-to-stop.

## 5. Tools and AI systems used
- Built with **React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons**
- Voice I/O: Browser **Web Speech API** (`SpeechRecognition` & `speechSynthesis`)
- Optional LLM: **Google Gemini (`gemini-2.5-flash`)** REST API (BYO key in browser)
- AI coding assistant used during development: Antigravity (reviewed and understood all engine modules and prompts)

---

## Live Interview Prep ("Be prepared to discuss")
- **Moment where it most often goes wrong**: Overlapping speech / background noise in a real shop causing ASR to drop the customer name or mishear a number (`do` vs `do` = "give" vs "two"!).
- **Scaling from 1 shop to 1,000 shops**: Move from `localStorage` to Postgres with per-shop tenant IDs, replace client-side BYO Gemini keys with a rate-limited backend proxy, use streaming Hindi/Hinglish ASR, add proper audit logs instead of mutating balances in place (double-entry ledger).
- **What I deliberately chose NOT to build**: No auth/login, no payment gateway, no phone number/Twilio setup, no inventory quantity tracking — focused strictly on the fast voice-to-udhaar/restock loop.
