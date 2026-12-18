import { Customer, RestockItem, Transaction } from '../types/khata';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function buildCustomerWhatsAppMessage(customer: Customer, shopName: string): string {
  return `Namaste ${customer.name} ji,\n\n${shopName} se yaad dila rahe hain ki aapka ₹${customer.balance} ka udhaar baaki hai. Kripya suvidha anusar jama kar dein.\n\nDhanyavaad!`;
}

export function buildDistributorWhatsAppMessage(items: RestockItem[], shopName: string): string {
  const open = items.filter((i) => !i.ordered);
  const lines = open.map(
    (i, idx) => `${idx + 1}. ${i.item} — ${i.qtyNote}${i.urgent ? ' (URGENT)' : ''}`
  );
  return `Namaste Bhaiya,\n${shopName} ke liye kal subah ye maal bhej dijiyega:\n\n${lines.join('\n')}\n\nDhanyavaad!`;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const withCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const encoded = encodeURIComponent(message);
  return withCountry ? `https://wa.me/${withCountry}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTransactionsCSV(transactions: Transaction[]): void {
  const header = ['Timestamp', 'Customer', 'Type', 'Amount (INR)', 'Items / Note', 'Raw Voice Transcript', 'Status'];
  const rows = transactions.map((t) => [
    formatDateTime(t.timestamp),
    t.customerName,
    t.type.toUpperCase(),
    String(t.amount),
    t.note.replace(/"/g, '""'),
    t.rawTranscript.replace(/"/g, '""'),
    t.undone ? 'UNDONE' : 'ACTIVE',
  ]);
  const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
  downloadFile(`bolkhata-ledger-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
}
