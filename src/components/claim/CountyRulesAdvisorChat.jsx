import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MessageSquare, Send, Loader2, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const AGENT_NAME = 'county_rules_advisor';

const SUGGESTED_QUESTIONS = [
  'What documents do I need for this county?',
  'Is notarization required here?',
  'What is the filing deadline for this county?',
  'Where do I mail the claim packet?',
  'How does my claimant role affect the requirements?',
];

export default function CountyRulesAdvisorChat({ claim }) {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const bottomRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startConversation = async (firstMessage) => {
    setStarted(true);
    setLoading(true);
    try {
      const county = claim?.county_name ? `${claim.county_name}${claim.state ? ', ' + claim.state : ''}` : 'unknown county';
      const context = `The user is working on a claim for ${claim?.owner_name || 'a claimant'} in ${county}. Claim stage: ${claim?.claim_stage || claim?.status || 'unknown'}. Surplus amount: ${claim?.amount ? '$' + Number(claim.amount).toLocaleString() : 'unknown'}.`;

      const conv = await base44.agents.createConversation({
        agent_name: AGENT_NAME,
        metadata: { name: `County rules — ${county}`, description: context },
      });
      setConversation(conv);

      const msg = await base44.agents.addMessage(conv, {
        role: 'user',
        content: `${context}\n\n${firstMessage}`,
      });

      const unsubscribe = base44.agents.subscribeToConversation(conv.id, (data) => {
        setMessages(data.messages || []);
        const lastMsg = (data.messages || []).slice(-1)[0];
        if (lastMsg?.role === 'assistant' && lastMsg?.content) {
          setLoading(false);
        }
      });

      return () => unsubscribe();
    } catch {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    if (!conversation) {
      await startConversation(text);
      return;
    }

    setLoading(true);
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    try {
      await base44.agents.addMessage(conversation, { role: 'user', content: text });
    } catch {
      setLoading(false);
    }
  };

  // Show intro + suggested questions before first message
  if (!started) {
    return (
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-primary" />
          </div>
          <div>
            <div className="font-semibold text-sm">County Rules Advisor</div>
            <div className="text-xs text-muted-foreground">Ask about rules for {claim?.county_name || 'this county'}</div>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => { setInput(q); startConversation(q); }}
              className="w-full text-left text-sm px-3 py-2 rounded-md border border-border hover:border-primary/40 hover:bg-muted/30 transition-colors text-muted-foreground hover:text-foreground"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <Input
            placeholder={`Ask about ${claim?.county_name || 'county'} rules…`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
            className="text-sm"
          />
          <Button size="icon" onClick={sendMessage} disabled={!input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </Card>
    );
  }

  // Chat view
  const visibleMessages = messages.filter((m) => m.role === 'user' || m.role === 'assistant');

  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 mb-4">
        <Bot className="w-4 h-4 text-primary" />
        <span className="font-semibold text-sm">County Rules Advisor</span>
      </div>

      <div className="space-y-4 max-h-96 overflow-y-auto pr-1 mb-4">
        {visibleMessages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-xl px-3 py-2.5 text-sm ${
              m.role === 'user'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground'
            }`}>
              {m.role === 'assistant'
                ? <ReactMarkdown className="prose prose-sm dark:prose-invert max-w-none">{m.content}</ReactMarkdown>
                : <p>{m.content.replace(/^.*?\n\n/, '')}</p>
              }
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-xl px-3 py-2.5 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex gap-2">
        <Input
          placeholder="Ask a follow-up…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
          className="text-sm"
          disabled={loading}
        />
        <Button size="icon" onClick={sendMessage} disabled={!input.trim() || loading}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}