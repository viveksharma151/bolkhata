export type SpeechLang = 'en-IN' | 'hi-IN';

export type EngineMode = 'auto' | 'local' | 'gemini';

export interface Customer {
  id: string;
  name: string;
  aliases: string[];
  phone?: string;
  balance: number; // positive = customer owes shopkeeper (udhaar)
  createdAt: string;
  updatedAt: string;
}

export interface TransactionItem {
  name: string;
  qty?: number;
  unit?: string;
  unitPrice?: number;
  subtotal: number;
}

export type TransactionType = 'udhaar' | 'payment';

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  amount: number;
  items: TransactionItem[];
  note: string;
  rawTranscript: string;
  timestamp: string;
  undone?: boolean;
}

export interface RestockItem {
  id: string;
  item: string;
  qtyNote: string;
  urgent: boolean;
  ordered: boolean;
  addedAt: string;
  rawTranscript?: string;
}

export interface CatalogItem {
  name: string;
  aliases: string[];
  defaultUnit: string;
  pricePerUnit: number;
}

export interface PendingDisambiguation {
  kind: 'disambiguate_customer';
  queryName: string;
  candidates: { id: string; name: string; balance: number }[];
  pendingIntent: ParsedAction;
  rawTranscript: string;
}

export interface PendingMissingPrice {
  kind: 'missing_price';
  customerName: string;
  customerId?: string;
  items: { name: string; qty: number; unit: string; knownSubtotal?: number }[];
  unknownItems: { name: string; qty: number; unit: string }[];
  rawTranscript: string;
}

export type PendingClarification = PendingDisambiguation | PendingMissingPrice;

export type ActionType =
  | 'udhaar'
  | 'payment'
  | 'restock'
  | 'query_balance'
  | 'query_summary'
  | 'undo_last'
  | 'correct_last'
  | 'create_customer_and_udhaar'
  | 'help'
  | 'unknown';

export interface ParsedItem {
  name: string;
  qty: number;
  unit: string;
  explicitAmount?: number;
}

export interface ParsedAction {
  type: ActionType;
  customerName?: string;
  amount?: number;
  items?: ParsedItem[];
  restockItem?: string;
  restockQtyNote?: string;
  restockUrgent?: boolean;
  note?: string;
  spokenReply?: string;
  confidence: number;
}

export interface TraceEntry {
  id: string;
  timestamp: string;
  engineUsed: 'local' | 'gemini' | 'gemini-fallback-local';
  latencyMs: number;
  rawTranscript: string;
  normalizedText: string;
  parsedActions: ParsedAction[];
  spokenReply: string;
  error?: string;
}

export interface ActionBadge {
  label: string;
  tone: 'udhaar' | 'payment' | 'restock' | 'warn' | 'info';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  badges?: ActionBadge[];
  quickReplies?: string[];
  engineUsed?: 'local' | 'gemini' | 'gemini-fallback-local';
}

export interface AppSettings {
  shopName: string;
  engineMode: EngineMode;
  geminiApiKey: string;
  geminiModel: string;
  speechLang: SpeechLang;
  handsFree: boolean;
  ttsEnabled: boolean;
  ttsRate: number;
  selectedVoiceURI: string;
}

export interface KhataState {
  customers: Customer[];
  transactions: Transaction[];
  restock: RestockItem[];
  catalog: CatalogItem[];
  pending: PendingClarification | null;
  messages: ChatMessage[];
  traces: TraceEntry[];
}
