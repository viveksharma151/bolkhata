import React, { useEffect, useRef } from 'react';
import { ActionBadge, ChatMessage } from '../types/khata';
import { formatTime } from '../utils/format';

interface ChatTimelineProps {
  messages: ChatMessage[];
  onQuickReply: (text: string) => void;
}

function badgeClass(tone: ActionBadge['tone']): string {
  switch (tone) {
    case 'udhaar':
      return 'bg-[#C2410C]/10 text-[#C2410C] border-[#C2410C]/20';
    case 'payment':
      return 'bg-[#0F5C4A]/10 text-[#0F5C4A] border-[#0F5C4A]/20';
    case 'restock':
      return 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20';
    case 'warn':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

export const ChatTimeline: React.FC<ChatTimelineProps> = ({ messages, onQuickReply }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#E8E0D4] bg-white shadow-xs">
      <div className="border-b border-[#E8E0D4] px-4 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#78716C]">
          Live Conversation
        </h2>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[380px]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? 'rounded-br-sm bg-[#0F5C4A] text-white'
                    : 'rounded-bl-sm border border-[#E8E0D4] bg-[#FBF8F3] text-[#1C1917]'
                }`}
              >
                <p>{msg.text}</p>

                {msg.badges && msg.badges.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.badges.map((b, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeClass(
                          b.tone
                        )}`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}

                {msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        onClick={() => onQuickReply(qr)}
                        className="rounded-lg border border-[#0F5C4A]/30 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F5C4A] shadow-2xs transition hover:bg-[#0F5C4A] hover:text-white"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <span className="mt-1 px-1 text-[10px] text-[#A8A29E]">
                {formatTime(msg.timestamp)}
                {msg.engineUsed ? ` • ${msg.engineUsed}` : ''}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
