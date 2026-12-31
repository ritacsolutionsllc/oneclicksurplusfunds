import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, MessageSquare, Users } from 'lucide-react';
import { format } from 'date-fns';

// Uses ClaimMessage entity scoped to a "team_chat" channel (no claim_id)
export default function TeamChat() {
  const { data: user } = useCurrentUser();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['team_chat'],
    // Newest 100, shown oldest first.
    queryFn: async () => (await base44.entities.ClaimMessage.filter({ channel: 'team_chat' }, '-created_date', 100)).reverse(),
    refetchInterval: 10000,
  });

  const sendMutation = useMutation({
    mutationFn: (body) => base44.entities.ClaimMessage.create({
      channel: 'team_chat',
      body,
      sender_name: user?.full_name || user?.email || 'Team member',
      sender_email: user?.email,
      direction: 'outbound',
      message_type: 'note',
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['team_chat'] });
      setText('');
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = () => {
    if (!text.trim()) return;
    sendMutation.mutate(text.trim());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card className="flex flex-col h-[600px] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
          <Users className="w-4 h-4 text-primary" />
        </div>
        <div>
          <div className="font-semibold text-sm">Team Chat</div>
          <div className="text-xs text-muted-foreground">Agency members only · messages visible to your team</div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {isLoading ? (
          <div className="text-center text-muted-foreground text-sm py-8">Loading messages…</div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <MessageSquare className="w-8 h-8 mb-3 opacity-40" />
            <p className="text-sm">No messages yet. Say hello to your team!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_email === user?.email;
            return (
              <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
                  {(msg.sender_name || '?')[0].toUpperCase()}
                </div>
                <div className={`max-w-[75%] ${isMe ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  <div className={`px-3 py-2 rounded-2xl text-sm ${isMe ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted rounded-tl-sm'}`}>
                    {msg.body}
                  </div>
                  <div className="text-[10px] text-muted-foreground px-1">
                    {!isMe && <span className="font-medium mr-1">{msg.sender_name || msg.sender_email}</span>}
                    {msg.created_date ? format(new Date(msg.created_date), 'h:mm a') : ''}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-card flex items-center gap-2">
        <Input
          className="flex-1"
          placeholder="Message your team…"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button size="icon" onClick={handleSend} disabled={!text.trim() || sendMutation.isPending}>
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}