import type { CatalogItem, Customer, ParsedAction, ParsedItem } from '../types/khata.ts';
import { normalizeHinglish } from './normalizer.ts';

const STOPWORDS = new Set([
  'ji', 'ne', 'ka', 'ki', 'ke', 'ko', 'se', 'aur', 'and', 'plus', 'likh', 'likho',
  'likhna', 'do', 'karo', 'kar', 'de', 'diya', 'liya', 'liye', 'udhaar', 'udhar',
  'credit', 'jama', 'paid', 'pay', 'diye', 'aaya', 'aaye', 'aa', 'gaya', 'gaye',
  'hua', 'hai', 'hain', 'tha', 'the', 'rs', 'mein', 'me', 'pe', 'par', 'khatam',
  'hone', 'wala', 'wali', 'low', 'stock', 'mangwana', 'mangwani', 'order', 'add',
  'batao', 'bata', 'kitna', 'baaki', 'baki', 'pending', 'balance', 'hisab', 'hisaab',
  'total', 'aaj', 'today', 'please', 'bhai', 'bhaiya', 'nahi', 'nahin', 'galti',
  'undo', 'hatao', 'hata', 'delete', 'cancel', 'last', 'entry', 'packet', 'kg',
  'litre', 'piece', 'box', 'crate', 'cup', 'bottle',
]);

function extractAmount(text: string): number | undefined {
  // Match "500 rs", "rs 500", or standalone number before jama/paid/udhaar
  const rsMatch = text.match(/(?:rs\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*rs)/i);
  if (rsMatch) {
    return parseFloat(rsMatch[1] || rsMatch[2]);
  }
  const jamaNum = text.match(/(\d+(?:\.\d+)?)\s*(?:jama|paid|pay|diye|aaya|aaye|udhaar|udhar)/i);
  if (jamaNum) {
    return parseFloat(jamaNum[1]);
  }
  const afterJama = text.match(/(?:jama|paid|pay|udhaar|udhar)\s*(?:karo|diye|kiya|kiye)?\s*(\d+(?:\.\d+)?)/i);
  if (afterJama) {
    return parseFloat(afterJama[1]);
  }
  return undefined;
}

function findCustomerMention(text: string, customers: Customer[]): string | undefined {
  // 1. Check known customers by longest alias match first
  const allMatches: { name: string; len: number }[] = [];
  for (const c of customers) {
    const terms = [c.name.toLowerCase(), ...c.aliases.map((a) => a.toLowerCase())];
    for (const term of terms) {
      if (term.length >= 2 && new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(text)) {
        allMatches.push({ name: term, len: term.length });
      }
    }
  }
  if (allMatches.length > 0) {
    allMatches.sort((a, b) => b.len - a.len);
    return allMatches[0].name;
  }

  // 2. Fallback: "<Name> ne ..." or "<Name> ka/ke/ki ..."
  const neMatch = text.match(/^([a-z]{2,18}(?:\s+[a-z]{2,15})?)\s+(?:ne|ka|ki|ke)\b/i);
  if (neMatch) {
    const candidate = neMatch[1].trim();
    const firstWord = candidate.split(' ')[0];
    if (!STOPWORDS.has(firstWord)) {
      return titleCase(candidate);
    }
  }

  const midMatch = text.match(/\b([a-z]{3,16})\s+(?:ji|ne|ka)\b/i);
  if (midMatch && !STOPWORDS.has(midMatch[1])) {
    return titleCase(midMatch[1]);
  }

  return undefined;
}

function extractItems(text: string, catalog: CatalogItem[]): ParsedItem[] {
  const items: ParsedItem[] = [];
  const usedNames = new Set<string>();

  for (const cat of catalog) {
    const sortedAliases = [...cat.aliases].sort((a, b) => b.length - a.length);
    for (const alias of sortedAliases) {
      const regex = new RegExp(`(?:(\\d+(?:\\.\\d+)?)\\s*(kg|g|litre|packet|piece|bottle|box|crate|cup)?\\s+)?\\b${escapeRegex(alias)}\\b`, 'i');
      const m = text.match(regex);
      if (m && !usedNames.has(cat.name)) {
        usedNames.add(cat.name);
        const qty = m[1] ? parseFloat(m[1]) : 1;
        const unit = m[2] || cat.defaultUnit;
        items.push({ name: cat.name, qty, unit });
        break;
      }
    }
  }

  // Also check unknown item pattern: "<qty> <unit> <word>"
  if (items.length === 0) {
    const unknownMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|g|litre|packet|piece|bottle|box|crate|cup)\s+([a-z][a-z0-9-]{2,20})/i);
    if (unknownMatch && !STOPWORDS.has(unknownMatch[3].toLowerCase())) {
      items.push({
        name: titleCase(unknownMatch[3]),
        qty: parseFloat(unknownMatch[1]),
        unit: unknownMatch[2],
      });
    }
  }

  return items;
}

export function parseLocalHinglish(
  rawTranscript: string,
  customers: Customer[],
  catalog: CatalogItem[]
): ParsedAction[] {
  const normalized = normalizeHinglish(rawTranscript);
  const actions: ParsedAction[] = [];

  // Split multi-intent clauses joined by "aur ... khatam" or "and ..."
  const clauses = normalized
    .split(/\s+(?:aur|and)\s+(?=[a-z]+.*(?:khatam|low stock|mangwa|jama|paid|udhaar|udhar|baki|baaki))/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    // 1. Undo / cancel last
    if (/\b(undo|hatao|hata do|galti|cancel last|last entry hata)\b/i.test(clause)) {
      actions.push({ type: 'undo_last', confidence: 0.95 });
      continue;
    }

    // 2. Inline correction ("nahi 2 nahi 3 kg", "nahi 500 nahi 300")
    if (/\b(nahi|nahin|galat)\b/i.test(clause) && /\d+/.test(clause)) {
      const nums = clause.match(/\d+(?:\.\d+)?/g);
      const correctedVal = nums && nums.length > 0 ? parseFloat(nums[nums.length - 1]) : undefined;
      const items = extractItems(clause, catalog);
      actions.push({
        type: 'correct_last',
        amount: items.length === 0 ? correctedVal : undefined,
        items: items.length > 0 ? items : undefined,
        confidence: 0.85,
      });
      continue;
    }

    // 3. Summary / Wrap-up query
    if (/\b(aaj ka hisaab|aaj ka hisab|total udhaar|total udhar|summary|wrap up|wrapup|sabse zyada|kisko sabse)\b/i.test(clause)) {
      actions.push({ type: 'query_summary', confidence: 0.92 });
      continue;
    }

    // 4. Restock / Low-stock
    if (/\b(khatam|low stock|mangwana|mangwani|order karna|stock kam|restock)\b/i.test(clause)) {
      const items = extractItems(clause, catalog);
      const restockItem =
        items.length > 0
          ? items[0].name
          : clause
              .replace(/\b(khatam|hone|wala|wali|hai|low|stock|mangwana|mangwani|order|karna|kam|restock|aur|ka|ki|ke)\b/gi, '')
              .trim() || 'General Item';
      const qtyNote =
        items.length > 0 && items[0].qty !== 1
          ? `${items[0].qty} ${items[0].unit}`
          : /\b(jaldi|urgent|turant|abhi)\b/i.test(clause)
          ? 'Urgent restock'
          : '1 pack / restock';
      actions.push({
        type: 'restock',
        restockItem: titleCase(restockItem),
        restockQtyNote: qtyNote,
        restockUrgent: /\b(jaldi|urgent|turant|khatam)\b/i.test(clause),
        confidence: 0.9,
      });
      continue;
    }

    const customerName = findCustomerMention(clause, customers);

    // 5. Balance query
    if (/\b(kitna baaki|kitna baki|balance|hisaab|hisab|kitna udhaar|kitna udhar)\b/i.test(clause) && customerName) {
      actions.push({
        type: 'query_balance',
        customerName,
        confidence: 0.9,
      });
      continue;
    }

    // 6. Payment received
    if (/\b(jama|paid|pay|diye|aaya|aaye|aa gaya|received|vasool|wapas)\b/i.test(clause)) {
      const amount = extractAmount(clause);
      if (customerName && amount && amount > 0) {
        actions.push({
          type: 'payment',
          customerName,
          amount,
          confidence: 0.92,
        });
        continue;
      }
    }

    // 7. Udhaar (credit sale)
    const items = extractItems(clause, catalog);
    const amount = extractAmount(clause);
    if (customerName && (items.length > 0 || (amount && amount > 0) || /\b(udhaar|udhar|likh|likho|liya|liye)\b/i.test(clause))) {
      actions.push({
        type: 'udhaar',
        customerName,
        amount,
        items,
        confidence: items.length > 0 || amount ? 0.9 : 0.72,
      });
      continue;
    }

    // 8. Help
    if (/\b(help|kya kar sakte|kaise use)\b/i.test(clause)) {
      actions.push({ type: 'help', confidence: 0.95 });
      continue;
    }

    actions.push({ type: 'unknown', confidence: 0.3 });
  }

  return actions;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
