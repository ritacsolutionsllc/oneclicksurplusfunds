import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canAccessCounty, hasProAccess } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProBadge from '@/components/common/ProBadge';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Star, Lock, ChevronRight, HelpCircle, Send } from 'lucide-react';
import DifficultyBadge from '@/components/common/DifficultyBadge';
import { getDifficultyKey } from '@/lib/countyDifficulty';
import CountySurplusChart from '@/components/playbooks/CountySurplusChart';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';

const HELP_TOPICS = [
  'Help with finding a county playbook',
  'Help with filing a claim',
  'Help with deadlines & timelines',
  'Help with document requirements',
  'Help with OSINT / skip tracing',
  'Help with outreach to claimants',
  'Help with my subscription or billing',
  'Help with the Deal Marketplace',
  'Help with team / agency features',
  'Something else',
];

export default function Playbooks() {
  const { data: user } = useCurrentUser();
  const userIsPro = hasProAccess(user?.plan);
  const [q, setQ] = useState('');
  const [difficulty, setDifficulty] = useState('all');
  const [helpTopic, setHelpTopic] = useState('');
  const [helpMessage, setHelpMessage] = useState('');
  const [helpSending, setHelpSending] = useState(false);
  const { toast } = useToast();

  const { data: counties = [], isLoading } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    staleTime: 5 * 60 * 1000,
  });

  const filtered = counties.filter((c) => {
    if (q) {
      const s = q.toLowerCase();
      const match = c.name?.toLowerCase().includes(s) || c.state?.toLowerCase().includes(s);
      if (!match) return false;
    }
    if (difficulty !== 'all' && getDifficultyKey(c) !== difficulty) return false;
    return true;
  });

  const handleHelpSubmit = async (e) => {
    e.preventDefault();
    if (!helpTopic || !helpMessage.trim()) return;
    setHelpSending(true);
    try {
      await base44.integrations.Core.SendEmail({
        to: 'support@oneclickit.online',
        subject: `[Playbooks Help] ${helpTopic}`,
        body: `Topic: ${helpTopic}\n\nFrom: ${user?.email || 'Unknown'}\n\nMessage:\n${helpMessage}`,
      });
      toast({ title: 'Message sent!', description: 'We\'ll get back to you shortly.' });
      setHelpTopic('');
      setHelpMessage('');
    } catch {
      toast({ title: 'Error', description: 'Could not send your message. Please try again.', variant: 'destructive' });
    }
    setHelpSending(false);
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="County Playbook Guides"
        title="County Playbook Guides"
        description="Operational guides for working surplus funds by jurisdiction. Know the rules, deadlines, and pitfalls before you start."
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {!isLoading && <CountySurplusChart counties={counties} />}

        <div className="flex flex-wrap items-center gap-3 max-w-xl">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search counties by name or state…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger className="w-[170px]"><SelectValue placeholder="Difficulty" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All difficulty</SelectItem>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="moderate">Moderate</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground">Loading counties…</div>
        ) : (
          <Card className="overflow-hidden">
            <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-muted/50 text-[11px] tracking-widest uppercase text-muted-foreground border-b border-border">
              <div className="col-span-3">County</div>
              <div className="col-span-1">State</div>
              <div className="col-span-2">Difficulty</div>
              <div className="col-span-2">Easy rating</div>
              <div className="col-span-3">Deadline</div>
              <div className="col-span-1 text-right">Open</div>
            </div>
            <div className="divide-y divide-border">
              {filtered.map((c) => {
                const access = canAccessCounty(user?.plan, c.slug);
                return (
                  <Link
                    key={c.id}
                    to={access ? `/playbooks/${c.slug}` : '/upgrade'}
                    className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-muted/40 transition-colors"
                  >
                    <div className="col-span-12 md:col-span-3 flex items-center gap-3">
                      <div>
                        <div className="font-medium flex items-center gap-2 flex-wrap">
                          {c.name}
                          {!access && <ProBadge variant="lock" />}
                          {c.is_demo && access && <span className="text-[10px] tracking-widest uppercase text-accent-foreground bg-accent/30 px-1.5 py-0.5 rounded">Demo</span>}
                        </div>
                        <div className="text-xs text-muted-foreground md:hidden flex items-center gap-2 mt-0.5">
                          {c.state} · <DifficultyBadge county={c} />
                        </div>
                      </div>
                    </div>
                    <div className="hidden md:block col-span-1 text-sm text-muted-foreground">{c.state}</div>
                    <div className="hidden md:block col-span-2"><DifficultyBadge county={c} /></div>
                    <div className="hidden md:flex col-span-2 items-center gap-0.5">
                      {[1,2,3,4,5].map((n) => (
                        <Star key={n} className={`w-3.5 h-3.5 ${n <= (c.easy_rating || 0) ? 'fill-accent text-accent' : 'text-border'}`} />
                      ))}
                    </div>
                    <div className="hidden md:block col-span-3 text-sm text-muted-foreground">{c.claim_deadline || '—'}</div>
                    <div className="hidden md:flex col-span-1 justify-end">
                      {access ? <ChevronRight className="w-4 h-4 text-muted-foreground" /> : <Lock className="w-4 h-4 text-muted-foreground" />}
                    </div>
                  </Link>
                );
              })}
              {filtered.length === 0 && (
                <div className="px-6 py-12 text-center text-muted-foreground italic">No counties match your search.</div>
              )}
            </div>
          </Card>
        )}

        {!userIsPro && <UpgradeCTA title="Unlock every county playbook" description="Rules text, official list URLs, county-specific checklists, fee caps, and filing offices." />}

        {/* Help Section */}
        <Card className="border-border">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <HelpCircle className="w-5 h-5 text-primary" />
              Need Help?
            </CardTitle>
            <p className="text-sm text-muted-foreground">Have a question about county playbooks or the platform? Send us a message and we'll get back to you.</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleHelpSubmit} className="space-y-4 max-w-xl">
              <div>
                <label className="text-sm font-medium mb-1.5 block">What do you need help with?</label>
                <Select value={helpTopic} onValueChange={setHelpTopic}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a topic…" />
                  </SelectTrigger>
                  <SelectContent>
                    {HELP_TOPICS.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Describe your question or issue</label>
                <Textarea
                  placeholder="Tell us more…"
                  value={helpMessage}
                  onChange={(e) => setHelpMessage(e.target.value)}
                  rows={4}
                />
              </div>
              <Button type="submit" disabled={!helpTopic || !helpMessage.trim() || helpSending}>
                <Send className="w-4 h-4 mr-2" />
                {helpSending ? 'Sending…' : 'Send Message'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}