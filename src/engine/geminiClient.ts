import { CatalogItem, Customer, ParsedAction, PendingClarification } from '../types/khata';
import { buildBolKhataSystemPrompt } from '../prompts/systemPrompt';

export interface GeminiParseResult {
  actions: ParsedAction[];
  spokenReply?: string;
}

export async function parseWithGemini(
  rawTranscript: string,
  apiKey: string,
  model: string,
  shopName: string,
  customers: Customer[],
  catalog: CatalogItem[],
  pending: PendingClarification | null
): Promise<GeminiParseResult> {
  const systemPrompt = buildBolKhataSystemPrompt(shopName, customers, catalog, pending);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model.trim() || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [{ text: `Shopkeeper said: "${rawTranscript}"` }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini API ${response.status}: ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned empty response');
  }

  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed.actions) || parsed.actions.length === 0) {
    throw new Error('Gemini JSON missing actions array');
  }

  return {
    actions: parsed.actions,
    spokenReply: typeof parsed.spokenReply === 'string' ? parsed.spokenReply : undefined,
  };
}
