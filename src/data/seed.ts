import type { AppSettings, CatalogItem, ChatMessage, Customer, KhataState, RestockItem, Transaction } from '../types/khata.ts';

export const DEFAULT_CATALOG: CatalogItem[] = [
  { name: 'Chini (Sugar)', aliases: ['chini', 'cheeni', 'sugar', 'sakkar', 'shakkar'], defaultUnit: 'kg', pricePerUnit: 46 },
  { name: 'Atta (Wheat Flour)', aliases: ['atta', 'aata', 'flour', 'gehu atta'], defaultUnit: 'kg', pricePerUnit: 42 },
  { name: 'Chawal (Rice)', aliases: ['chawal', 'rice', 'basmati'], defaultUnit: 'kg', pricePerUnit: 65 },
  { name: 'Toor Dal', aliases: ['dal', 'daal', 'toor dal', 'arhar dal'], defaultUnit: 'kg', pricePerUnit: 140 },
  { name: 'Doodh (Milk)', aliases: ['doodh', 'dudh', 'milk', 'amul doodh', 'thaili'], defaultUnit: 'packet', pricePerUnit: 33 },
  { name: 'Sarso Tel (Mustard Oil)', aliases: ['tel', 'oil', 'sarso tel', 'mustard oil', 'refined'], defaultUnit: 'litre', pricePerUnit: 155 },
  { name: 'Parle-G', aliases: ['parle g', 'parle-g', 'parle', 'biscuit', 'biskut'], defaultUnit: 'packet', pricePerUnit: 10 },
  { name: 'Maggi', aliases: ['maggi', 'maggie', 'noodles'], defaultUnit: 'packet', pricePerUnit: 15 },
  { name: 'Chai Patti (Tea)', aliases: ['chai', 'chai patti', 'tea', 'patti'], defaultUnit: 'packet', pricePerUnit: 60 },
  { name: 'Namak (Salt)', aliases: ['namak', 'salt', 'tata salt'], defaultUnit: 'packet', pricePerUnit: 28 },
  { name: 'Sabun (Soap)', aliases: ['sabun', 'soap', 'lifebuoy', 'lux', 'dettol'], defaultUnit: 'piece', pricePerUnit: 35 },
  { name: 'Ande (Eggs)', aliases: ['anda', 'ande', 'egg', 'eggs'], defaultUnit: 'piece', pricePerUnit: 8 },
  { name: 'Bread', aliases: ['bread', 'double roti', 'pav'], defaultUnit: 'packet', pricePerUnit: 40 },
  { name: 'Dahi (Curd)', aliases: ['dahi', 'curd'], defaultUnit: 'cup', pricePerUnit: 25 },
  { name: 'Cold Drink', aliases: ['cold drink', 'coke', 'pepsi', 'thums up', 'sprite'], defaultUnit: 'bottle', pricePerUnit: 40 },
];

export const SAMPLE_CUSTOMERS: Customer[] = [
  {
    id: 'cust-rahul-sharma',
    name: 'Rahul Sharma',
    aliases: ['rahul', 'rahul sharma', 'sharma', 'sharma ji'],
    phone: '9876543210',
    balance: 340,
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: 'cust-amit-sharma',
    name: 'Amit Sharma',
    aliases: ['amit', 'amit sharma', 'sharma', 'sharma ji'],
    phone: '9811122233',
    balance: 185,
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'cust-raju-verma',
    name: 'Raju Verma',
    aliases: ['raju', 'raju verma', 'verma', 'verma ji'],
    phone: '9822334455',
    balance: 720,
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'cust-sunita-devi',
    name: 'Sunita Devi',
    aliases: ['sunita', 'sunita devi', 'sunita aunty', 'aunty'],
    phone: '9899001122',
    balance: 120,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
];

export const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-seed-1',
    customerId: 'cust-raju-verma',
    customerName: 'Raju Verma',
    type: 'udhaar',
    amount: 720,
    items: [
      { name: 'Chawal (Rice)', qty: 5, unit: 'kg', unitPrice: 65, subtotal: 325 },
      { name: 'Toor Dal', qty: 2, unit: 'kg', unitPrice: 140, subtotal: 280 },
      { name: 'Sarso Tel (Mustard Oil)', qty: 0.75, unit: 'litre', unitPrice: 155, subtotal: 115 },
    ],
    note: 'Opening sample udhaar',
    rawTranscript: 'Raju ka 5 kg chawal 2 kg dal udhaar',
    timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'tx-seed-2',
    customerId: 'cust-rahul-sharma',
    customerName: 'Rahul Sharma',
    type: 'udhaar',
    amount: 340,
    items: [
      { name: 'Atta (Wheat Flour)', qty: 5, unit: 'kg', unitPrice: 42, subtotal: 210 },
      { name: 'Chini (Sugar)', qty: 2, unit: 'kg', unitPrice: 46, subtotal: 92 },
      { name: 'Namak (Salt)', qty: 1, unit: 'packet', unitPrice: 28, subtotal: 28 },
      { name: 'Parle-G', qty: 1, unit: 'packet', unitPrice: 10, subtotal: 10 },
    ],
    note: 'Opening sample udhaar',
    rawTranscript: 'Rahul Sharma 5 kg atta 2 kg chini',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
  },
];

export const SAMPLE_RESTOCK: RestockItem[] = [
  {
    id: 'rst-seed-1',
    item: 'Amul Taaza Doodh',
    qtyNote: '2 crates',
    urgent: true,
    ordered: false,
    addedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: 'rst-seed-2',
    item: 'Parle-G ₹10 Pack',
    qtyNote: '1 box',
    urgent: false,
    ordered: false,
    addedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

export const WELCOME_MESSAGE: ChatMessage = {
  id: 'msg-welcome',
  role: 'agent',
  text: 'Namaste! Main BolKhata hoon. Mic dabaiye aur seedha boliyega — jaise "Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya", "Raju ka 500 jama karo", ya "Doodh khatam hone wala hai".',
  timestamp: new Date().toISOString(),
  badges: [{ label: 'Ready • Hinglish Voice', tone: 'info' }],
};

export const DEFAULT_SETTINGS: AppSettings = {
  shopName: 'Gupta Kirana Store',
  engineMode: 'auto',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  speechLang: 'en-IN',
  handsFree: true,
  ttsEnabled: true,
  ttsRate: 1.05,
  selectedVoiceURI: '',
};

export function createSampleState(): KhataState {
  return {
    customers: structuredClone(SAMPLE_CUSTOMERS),
    transactions: structuredClone(SAMPLE_TRANSACTIONS),
    restock: structuredClone(SAMPLE_RESTOCK),
    catalog: structuredClone(DEFAULT_CATALOG),
    pending: null,
    messages: [{ ...WELCOME_MESSAGE, timestamp: new Date().toISOString() }],
    traces: [],
  };
}

export function createEmptyState(): KhataState {
  return {
    customers: [],
    transactions: [],
    restock: [],
    catalog: structuredClone(DEFAULT_CATALOG),
    pending: null,
    messages: [{ ...WELCOME_MESSAGE, timestamp: new Date().toISOString() }],
    traces: [],
  };
}
