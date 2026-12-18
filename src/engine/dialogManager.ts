import type {
  ActionBadge,
  CatalogItem,
  Customer,
  KhataState,
  ParsedAction,
  PendingClarification,
  RestockItem,
  Transaction,
  TransactionItem,
} from '../types/khata.ts';
import { normalizeHinglish } from './normalizer.ts';

export interface DialogOutcome {
  nextState: KhataState;
  spokenReply: string;
  badges: ActionBadge[];
  quickReplies?: string[];
}

function findMatchingCustomers(query: string, customers: Customer[]): Customer[] {
  const q = query.toLowerCase().replace(/\bji\b/g, '').trim();
  if (!q) return [];

  // Exact full name match first
  const exact = customers.filter((c) => c.name.toLowerCase() === q);
  if (exact.length === 1) return exact;

  // Alias or partial match
  return customers.filter((c) => {
    const nameLower = c.name.toLowerCase();
    if (nameLower.includes(q)) return true;
    return c.aliases.some((a) => {
      const al = a.toLowerCase().replace(/\bji\b/g, '').trim();
      return al === q || al.includes(q) || q.includes(al);
    });
  });
}

function findCatalogItem(name: string, catalog: CatalogItem[]): CatalogItem | undefined {
  const n = name.toLowerCase();
  return catalog.find(
    (c) =>
      c.name.toLowerCase() === n ||
      c.aliases.some((a) => a.toLowerCase() === n || n.includes(a.toLowerCase()))
  );
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function executeTurn(
  state: KhataState,
  rawTranscript: string,
  actions: ParsedAction[],
  geminiSpokenReply?: string
): DialogOutcome {
  let customers = [...state.customers];
  let transactions = [...state.transactions];
  let restock = [...state.restock];
  let pending: PendingClarification | null = state.pending;

  const badges: ActionBadge[] = [];
  const replies: string[] = [];
  let quickReplies: string[] | undefined;

  // 0. Check if we are resolving a pending clarification first!
  if (pending) {
    const norm = normalizeHinglish(rawTranscript);

    if (/\b(cancel|chhodo|rehne do|bhool jao)\b/i.test(norm)) {
      pending = null;
      return {
        nextState: { ...state, pending: null },
        spokenReply: 'Theek hai, pichla sawaal cancel kar diya.',
        badges: [{ label: 'Cancelled', tone: 'info' }],
      };
    }

    if (pending.kind === 'disambiguate_customer') {
      let chosen = pending.candidates.find((c) =>
        norm.includes(c.name.toLowerCase()) ||
        norm.includes(c.name.split(' ')[0].toLowerCase())
      );
      if (!chosen && /\b(pehle|first|1)\b/i.test(norm)) {
        chosen = pending.candidates[0];
      } else if (!chosen && /\b(dusre|second|2)\b/i.test(norm)) {
        chosen = pending.candidates[1];
      }

      if (chosen) {
        const resolvedAction: ParsedAction = {
          ...pending.pendingIntent,
          customerName: chosen.name,
        };
        pending = null;
        return executeTurn(
          { ...state, pending: null },
          pendingSafeTranscript(rawTranscript, resolvedAction),
          [resolvedAction]
        );
      } else {
        const names = pending.candidates.map((c) => c.name).join(' ya ');
        return {
          nextState: state,
          spokenReply: `Samjha nahi — ${names} mein se kaun?`,
          badges: [{ label: 'Clarification Needed', tone: 'warn' }],
          quickReplies: pending.candidates.map((c) => c.name),
        };
      }
    }

    if (pending.kind === 'missing_price') {
      const numMatch = norm.match(/(\d+(?:\.\d+)?)/);
      if (numMatch) {
        const price = parseFloat(numMatch[1]);
        const target = pending.unknownItems[0];
        const totalKnown = pending.items.reduce((s, i) => s + (i.knownSubtotal || 0), 0);
        const addedSubtotal = Math.round(price * target.qty);
        const totalAmount = totalKnown + addedSubtotal;

        const txItems: TransactionItem[] = [
          ...pending.items
            .filter((i) => i.knownSubtotal !== undefined)
            .map((i) => ({
              name: i.name,
              qty: i.qty,
              unit: i.unit,
              subtotal: i.knownSubtotal || 0,
            })),
          {
            name: target.name,
            qty: target.qty,
            unit: target.unit,
            unitPrice: price,
            subtotal: addedSubtotal,
          },
        ];

        const res = commitUdhaar(
          customers,
          transactions,
          pending.customerName,
          totalAmount,
          txItems,
          pending.rawTranscript
        );
        customers = res.customers;
        transactions = res.transactions;
        pending = null;

        return {
          nextState: { ...state, customers, transactions, pending: null },
          spokenReply: `${res.customer.name} ke khate mein ₹${totalAmount} udhaar likh diya. Total baaki ₹${res.customer.balance}.`,
          badges: [{ label: `+₹${totalAmount} Udhaar`, tone: 'udhaar' }],
        };
      } else {
        return {
          nextState: state,
          spokenReply: `${pending.unknownItems[0].name} ka rate kitne rupaye hai?`,
          badges: [{ label: 'Price Needed', tone: 'warn' }],
          quickReplies: ['₹20', '₹40', '₹50', '₹100'],
        };
      }
    }
  }

  // 1. Execute each parsed action
  for (const action of actions) {
    switch (action.type) {
      case 'udhaar': {
        const qName = action.customerName?.trim();
        if (!qName) {
          replies.push('Kis customer ke naam udhaar likhna hai?');
          badges.push({ label: 'Name Missing', tone: 'warn' });
          break;
        }

        const matches = findMatchingCustomers(qName, customers);
        if (matches.length > 1) {
          pending = {
            kind: 'disambiguate_customer',
            queryName: qName,
            candidates: matches.map((m) => ({ id: m.id, name: m.name, balance: m.balance })),
            pendingIntent: action,
            rawTranscript,
          };
          const names = matches.map((m) => m.name).join(' ya ');
          replies.push(`Kaunse ${qName} — ${names}?`);
          badges.push({ label: 'Clarification Needed', tone: 'warn' });
          quickReplies = matches.map((m) => m.name);
          break;
        }

        const resolvedName = matches.length === 1 ? matches[0].name : titleCase(qName);
        const items = action.items || [];
        const txItems: TransactionItem[] = [];
        const unknownItems: { name: string; qty: number; unit: string }[] = [];

        for (const it of items) {
          const cat = findCatalogItem(it.name, state.catalog);
          if (cat) {
            const sub = Math.round(cat.pricePerUnit * it.qty);
            txItems.push({
              name: cat.name,
              qty: it.qty,
              unit: it.unit || cat.defaultUnit,
              unitPrice: cat.pricePerUnit,
              subtotal: sub,
            });
          } else {
            unknownItems.push({ name: it.name, qty: it.qty, unit: it.unit });
          }
        }

        if (unknownItems.length > 0 && !action.amount) {
          pending = {
            kind: 'missing_price',
            customerName: resolvedName,
            customerId: matches[0]?.id,
            items: txItems.map((t) => ({
              name: t.name,
              qty: t.qty || 1,
              unit: t.unit || 'piece',
              knownSubtotal: t.subtotal,
            })),
            unknownItems,
            rawTranscript,
          };
          replies.push(`${unknownItems[0].name} ka rate kitne rupaye hai?`);
          badges.push({ label: 'Price Needed', tone: 'warn' });
          quickReplies = ['₹20', '₹40', '₹50', '₹100'];
          break;
        }

        const computedAmount =
          action.amount && action.amount > 0
            ? Math.round(action.amount)
            : txItems.reduce((sum, i) => sum + i.subtotal, 0);

        if (computedAmount <= 0) {
          replies.push(`${resolvedName} ka kitne rupaye ka udhaar likhna hai?`);
          badges.push({ label: 'Amount Needed', tone: 'warn' });
          break;
        }

        const res = commitUdhaar(customers, transactions, resolvedName, computedAmount, txItems, rawTranscript);
        customers = res.customers;
        transactions = res.transactions;
        badges.push({ label: `+₹${computedAmount} Udhaar`, tone: 'udhaar' });
        replies.push(
          `${res.customer.name} ke khate mein ₹${computedAmount} udhaar likh diya. Ab total ₹${res.customer.balance} baaki hai.`
        );
        break;
      }

      case 'payment': {
        const qName = action.customerName?.trim();
        const amount = action.amount ? Math.round(action.amount) : 0;
        if (!qName || amount <= 0) {
          replies.push('Kisne kitne rupaye jama kiye, kripya phir se boliyega.');
          badges.push({ label: 'Incomplete', tone: 'warn' });
          break;
        }

        const matches = findMatchingCustomers(qName, customers);
        if (matches.length > 1) {
          pending = {
            kind: 'disambiguate_customer',
            queryName: qName,
            candidates: matches.map((m) => ({ id: m.id, name: m.name, balance: m.balance })),
            pendingIntent: action,
            rawTranscript,
          };
          const names = matches.map((m) => m.name).join(' ya ');
          replies.push(`Kaunse ${qName} ne ₹${amount} jama kiye — ${names}?`);
          badges.push({ label: 'Clarification Needed', tone: 'warn' });
          quickReplies = matches.map((m) => m.name);
          break;
        }

        const target = matches[0];
        if (!target) {
          replies.push(`${titleCase(qName)} ka khata nahi mila. Pehle udhaar entry banayein.`);
          badges.push({ label: 'Not Found', tone: 'warn' });
          break;
        }

        const newBalance = Math.max(0, target.balance - amount);
        const now = new Date().toISOString();
        customers = customers.map((c) =>
          c.id === target.id ? { ...c, balance: newBalance, updatedAt: now } : c
        );
        const tx: Transaction = {
          id: uid('tx'),
          customerId: target.id,
          customerName: target.name,
          type: 'payment',
          amount,
          items: [],
          note: 'Payment received',
          rawTranscript,
          timestamp: now,
        };
        transactions = [tx, ...transactions];
        badges.push({ label: `-₹${amount} Jama`, tone: 'payment' });
        replies.push(
          `${target.name} ka ₹${amount} jama ho gaya. ${
            newBalance === 0 ? 'Khata clear ho gaya!' : `Ab ₹${newBalance} baaki hai.`
          }`
        );
        break;
      }

      case 'restock': {
        const item = action.restockItem || 'General Item';
        const qtyNote = action.restockQtyNote || 'Restock needed';
        const newItem: RestockItem = {
          id: uid('rst'),
          item,
          qtyNote,
          urgent: Boolean(action.restockUrgent),
          ordered: false,
          addedAt: new Date().toISOString(),
          rawTranscript,
        };
        restock = [newItem, ...restock];
        badges.push({ label: `Restock: ${item}`, tone: 'restock' });
        replies.push(`${item} restock list mein add kar diya.`);
        break;
      }

      case 'query_balance': {
        const qName = action.customerName?.trim();
        if (!qName) {
          replies.push('Kiska balance dekhna hai?');
          break;
        }
        const matches = findMatchingCustomers(qName, customers);
        if (matches.length === 0) {
          replies.push(`${titleCase(qName)} ka koi khata nahi hai.`);
        } else if (matches.length === 1) {
          const c = matches[0];
          replies.push(`${c.name} ka ₹${c.balance} baaki hai.`);
          badges.push({ label: `₹${c.balance} Due`, tone: 'info' });
        } else {
          const breakdown = matches.map((m) => `${m.name} ₹${m.balance}`).join(', ');
          replies.push(`${breakdown} baaki hai.`);
          badges.push({ label: 'Balance Check', tone: 'info' });
        }
        break;
      }

      case 'query_summary': {
        const totalPending = customers.reduce((s, c) => s + c.balance, 0);
        const top = [...customers].sort((a, b) => b.balance - a.balance)[0];
        const openRestock = restock.filter((r) => !r.ordered).length;
        replies.push(
          `Total ₹${totalPending} udhaar baaki hai. ${
            top && top.balance > 0 ? `Sabse zyada ${top.name} ka ₹${top.balance} hai.` : ''
          } ${openRestock} items restock list mein hain.`
        );
        badges.push({ label: 'Daily Summary', tone: 'info' });
        break;
      }

      case 'undo_last': {
        const lastActive = transactions.find((t) => !t.undone);
        if (!lastActive) {
          replies.push('Undo karne ke liye koi recent entry nahi hai.');
          break;
        }
        transactions = transactions.map((t) =>
          t.id === lastActive.id ? { ...t, undone: true } : t
        );
        customers = customers.map((c) => {
          if (c.id !== lastActive.customerId) return c;
          const reverted =
            lastActive.type === 'udhaar'
              ? Math.max(0, c.balance - lastActive.amount)
              : c.balance + lastActive.amount;
          return { ...c, balance: reverted, updatedAt: new Date().toISOString() };
        });
        badges.push({ label: 'Undone', tone: 'warn' });
        replies.push(`Last entry (${lastActive.customerName} ₹${lastActive.amount}) undo kar di.`);
        break;
      }

      case 'correct_last': {
        const lastActive = transactions.find((t) => !t.undone);
        if (!lastActive) {
          replies.push('Correct karne ke liye koi recent entry nahi hai.');
          break;
        }
        let newAmount = action.amount;
        let newItems = lastActive.items;

        if (action.items && action.items.length > 0) {
          newItems = action.items.map((it) => {
            const cat = findCatalogItem(it.name, state.catalog);
            const unitPrice = cat ? cat.pricePerUnit : 0;
            return {
              name: cat ? cat.name : it.name,
              qty: it.qty,
              unit: it.unit,
              unitPrice,
              subtotal: Math.round(unitPrice * it.qty),
            };
          });
          const sum = newItems.reduce((s, i) => s + i.subtotal, 0);
          if (sum > 0) newAmount = sum;
        }

        if (!newAmount || newAmount <= 0) {
          replies.push('Naya amount samajh nahi aaya, kripya phir se boliyega.');
          break;
        }

        const diff = newAmount - lastActive.amount;
        transactions = transactions.map((t) =>
          t.id === lastActive.id
            ? { ...t, amount: newAmount!, items: newItems, note: 'Corrected by voice' }
            : t
        );
        customers = customers.map((c) => {
          if (c.id !== lastActive.customerId) return c;
          const updated =
            lastActive.type === 'udhaar'
              ? Math.max(0, c.balance + diff)
              : Math.max(0, c.balance - diff);
          return { ...c, balance: updated, updatedAt: new Date().toISOString() };
        });
        badges.push({ label: `Updated to ₹${newAmount}`, tone: 'info' });
        replies.push(`${lastActive.customerName} ki entry ₹${newAmount} par update kar di.`);
        break;
      }

      case 'help': {
        replies.push(
          'Aap bol sakte hain: "Sharma ji ne 2 kg chini udhaar liya", "Raju ka 500 jama karo", "Doodh khatam hone wala hai", ya "Aaj ka hisaab batao".'
        );
        badges.push({ label: 'Help', tone: 'info' });
        break;
      }

      default: {
        replies.push(
          'Samjha nahi — kripya customer ka naam aur item ya amount boliyega, jaise "Raju ka 200 udhaar likho".'
        );
        badges.push({ label: 'Not Understood', tone: 'warn' });
      }
    }
  }

  const finalReply =
    replies.length > 0
      ? replies.join(' ')
      : geminiSpokenReply || 'Ho gaya!';

  return {
    nextState: {
      ...state,
      customers,
      transactions,
      restock,
      pending,
    },
    spokenReply: finalReply,
    badges,
    quickReplies,
  };
}

function commitUdhaar(
  customers: Customer[],
  transactions: Transaction[],
  customerName: string,
  amount: number,
  items: TransactionItem[],
  rawTranscript: string
): { customers: Customer[]; transactions: Transaction[]; customer: Customer } {
  const now = new Date().toISOString();
  let target = customers.find((c) => c.name.toLowerCase() === customerName.toLowerCase());

  if (!target) {
    target = {
      id: uid('cust'),
      name: customerName,
      aliases: [customerName.toLowerCase(), customerName.split(' ')[0].toLowerCase()],
      balance: amount,
      createdAt: now,
      updatedAt: now,
    };
    customers = [target, ...customers];
  } else {
    target = { ...target, balance: target.balance + amount, updatedAt: now };
    customers = customers.map((c) => (c.id === target!.id ? target! : c));
  }

  const tx: Transaction = {
    id: uid('tx'),
    customerId: target.id,
    customerName: target.name,
    type: 'udhaar',
    amount,
    items,
    note: items.length > 0 ? items.map((i) => `${i.qty || 1} ${i.unit || ''} ${i.name}`).join(', ') : 'Voice udhaar',
    rawTranscript,
    timestamp: now,
  };
  transactions = [tx, ...transactions];

  return { customers, transactions, customer: target };
}

function pendingSafeTranscript(raw: string, action: ParsedAction): string {
  return `${action.customerName || ''} (${raw})`.trim();
}

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}
