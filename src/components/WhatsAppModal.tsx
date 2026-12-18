import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { Customer } from '../types/khata';
import { buildCustomerWhatsAppMessage, buildWhatsAppUrl } from '../utils/format';

interface WhatsAppModalProps {
  customer: Customer | null;
  shopName: string;
  onClose: () => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  customer,
  shopName,
  onClose,
}) => {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (customer) {
      setPhone(customer.phone || '');
      setMessage(buildCustomerWhatsAppMessage(customer, shopName));
      setCopied(false);
    }
  }, [customer, shopName]);

  if (!customer) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#E8E0D4] bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E0D4] pb-3">
          <h3 className="font-display text-base font-bold text-[#1C1917]">
            WhatsApp Udhaar Reminder
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 text-[#78716C] hover:bg-[#F5EFE6]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#57534E]">
              Customer Phone (optional, 10 digits)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              className="mt-1 w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3 py-2 text-sm focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E]">Message</label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] p-3 text-sm focus:border-[#0F5C4A] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E0D4] bg-[#FBF8F3] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F5EFE6]"
          >
            {copied ? <Check className="h-4 w-4 text-[#0F5C4A]" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          <a
            href={buildWhatsAppUrl(phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F5C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4739]"
          >
            <ExternalLink className="h-4 w-4" />
            Open WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
