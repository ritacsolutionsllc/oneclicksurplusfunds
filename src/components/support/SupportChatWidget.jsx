import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { MessageCircle, X, Send, Loader2, User, Sparkles, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

const STORAGE_KEY = 'surplusfunds_support_convo_id';
const SUPPORT_EMAIL = 'support@oneclickit.online';

export default function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState(() => localStorage.getItem(STORAGE_KEY) || null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const scrollRef = useRef(null);
  const unsubRef = useRef(null);

  // Open existing conversation or create one when widget is opened
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const init = async () => {
      try {
        setInitializing(true);
        let convoId = conversationId;
        if (!convoId) {
          const created = await base44.agents.createConversation({
            agent_name: 'support_assistant',
            metadata: { name: 'Support chat', description: 'In-app support conversation' },
          });
          convoId = created?.id;
          if (convoId) {
            localStorage.setItem(STORAGE_KEY, convoId);
            if (!cancelled) setConversationId(convoId);
          }
        } else {
          const existing = await base44.agents.getConversation(convoId);
          if (existing?.messages && !cancelled) setMessages(existing.messages);
        }
      } catch (e) {
        console.error('Support chat init failed', e);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    };

    init();
    return () => { cancelled = true; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to live updates
  useEffect(() => {
    if (!conversationId || !open) return;
    const unsub = base44.agents.subscribeToConversation(conversationId, (data) => {
      if (data?.messages) setMessages(data.messages);
    });
    unsubRef.current = unsub;
    return () => { if (unsub) unsub(); };
  }, [conversationId, open]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || !conversationId || sending) return;
    setSending(true);
    setInput('');
    try {
      const convo = await base44.agents.getConversation(conversationId);
      await base44.agents.addMessage(convo, { role: 'user', content: text });
    } catch (e) {
      console.error('Send failed', e);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const visibleMessages = messages.filter(m => m.role === 'user' || (m.role === 'assistant' && m.content));

  return (
    <>
      {/* Floating bubble */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-20 lg:bottom-6 right-6 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center"
          aria-label="Open support chat"
        >
          <MessageCircle className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-accent border-2 border-background animate-pulse-soft" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[380px] h-[560px] max-h-[calc(100vh-6rem)] bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-primary/90 text-primary-foreground p-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary-foreground/15 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 text-accent" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-base leading-tight truncate">SurplusFunds Assistant</div>
                <div className="text-[11px] text-primary-foreground/70 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse-soft" />
                  AI · usually replies instantly
                </div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-md hover:bg-primary-foreground/10 transition-colors flex-shrink-0"
              aria-label="Close chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-background">
            {initializing && (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin mr-2" /> Starting chat…
              </div>
            )}

            {!initializing && visibleMessages.length === 0 && (
              <div className="text-center py-6 px-2">
                <div className="text-sm text-muted-foreground">
                  Hi! I'm here to help with claims, counties, pricing, or anything about the platform.
                </div>
                <div className="mt-4 grid gap-1.5">
                  {[
                    'How does the claim workflow work?',
                    'What\'s in Pro vs Starter?',
                    'How do I find leads in my state?',
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      className="text-left text-xs px-3 py-2 rounded-lg border border-border hover:bg-secondary transition-colors text-foreground/80"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {visibleMessages.map((msg, i) => (
              <MessageBubble key={i} message={msg} />
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground pl-10">
                <Loader2 className="w-3 h-3 animate-spin" /> Thinking…
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border bg-card flex-shrink-0">
            <div className="p-3 flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question…"
                rows={1}
                className="flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring max-h-24"
              />
              <Button
                size="icon"
                onClick={sendMessage}
                disabled={!input.trim() || sending || !conversationId}
                className="flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <div className="px-3 pb-2.5 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Powered by AI · not legal advice</span>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Help%20from%20SurplusFunds`}
                className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
              >
                <Mail className="w-3 h-3" /> Talk to a human
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={cn('flex gap-2', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
        </div>
      )}
      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-3.5 py-2 text-sm',
          isUser
            ? 'bg-primary text-primary-foreground rounded-br-sm'
            : 'bg-secondary text-foreground rounded-bl-sm'
        )}
      >
        {isUser ? (
          <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_a]:text-primary">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
          <User className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}