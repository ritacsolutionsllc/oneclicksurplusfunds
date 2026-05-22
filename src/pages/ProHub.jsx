import React from 'react';
import { Map, Microscope, FileText, Sparkles, Users, Video, Briefcase, GraduationCap } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProLocked from '@/components/pro/ProLocked';
import ProBenefitCard from '@/components/pro/ProBenefitCard';
import { Card } from '@/components/ui/card';

const BENEFITS = [
  {
    icon: Map,
    title: 'Advanced County Playbooks',
    description: 'Deep-dive walkthroughs, sample filled forms, deadlines, and pitfalls for every Pro county.',
    to: '/playbooks',
    cta: 'Open Playbooks',
  },
  {
    icon: Microscope,
    title: 'OSINT Lab',
    description: 'People, phone, email, and property lookups with saved history and cached results.',
    to: '/research',
    cta: 'Open Research Lab',
  },
  {
    icon: GraduationCap,
    title: 'Full Curriculum',
    description: 'Every Pro lesson across Foundations, Legal, County Research, Process, Outreach, and OSINT.',
    to: '/learn',
    cta: 'Open Learn',
  },
  {
    icon: Briefcase,
    title: 'Claim Packet Builder',
    description: 'Auto-generated tasks, fee agreements, and signed packets — all in the Workspace.',
    to: '/workspace',
    cta: 'Open Workspace',
  },
  {
    icon: FileText,
    title: 'Templates Library',
    description: 'Attorney-ready affidavits, fee agreements, POAs, and client reports.',
    badge: 'Coming soon',
  },
  {
    icon: Sparkles,
    title: 'Pro Tips',
    description: 'Weekly 1–2 minute posts: county quirks, OSINT tricks, letter phrasing that gets approved.',
    badge: 'Coming soon',
  },
  {
    icon: Video,
    title: 'Monthly Office Hours',
    description: 'Live Q&A and case review with the team. Recordings posted here after each session.',
    badge: 'Coming soon',
  },
  {
    icon: Users,
    title: 'Private Community',
    description: 'Operator-only channel for case questions, pattern sharing, and pricing benchmarks.',
    badge: 'Coming soon',
  },
];

export default function ProHub() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);

  if (!userIsPro) return <ProLocked />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Members Only"
        title={`Welcome back${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.`}
        description="Everything Pro members get — playbooks, OSINT, templates, weekly tips, and live office hours."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-12">
        {/* This week */}
        <section>
          <div className="mb-5">
            <h2 className="font-display text-2xl leading-tight">This week</h2>
            <p className="text-muted-foreground text-sm mt-1">A weekly snapshot to keep momentum.</p>
          </div>
          <Card className="p-6 bg-gradient-to-br from-accent/5 to-background border-accent/30">
            <div className="text-[11px] tracking-[0.22em] uppercase text-accent-foreground/80 mb-2">Pro Tip · Week of May 18</div>
            <h3 className="font-display text-2xl leading-tight">Pull tax sale lists every Monday morning.</h3>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Most counties publish updates over the weekend. Being first to fresh inventory on Monday gives you a 5–7 day head start on competitors who batch-pull at end of month.
            </p>
          </Card>
        </section>

        {/* Benefits grid */}
        <section>
          <div className="mb-6">
            <h2 className="font-display text-2xl leading-tight">Everything in Pro</h2>
            <p className="text-muted-foreground text-sm mt-1">Click any tile to jump straight to the tool.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BENEFITS.map((b) => (
              <ProBenefitCard key={b.title} {...b} />
            ))}
          </div>
        </section>

        {/* Founder note */}
        <section>
          <Card className="p-6">
            <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground mb-2">A note</div>
            <h3 className="font-display text-xl leading-tight">More is shipping every week.</h3>
            <p className="text-muted-foreground text-sm mt-2 max-w-2xl">
              Pro Tips, templates, office hours, and the community channel are being rolled out over the next few weeks. Your subscription locks in current pricing — everything we ship lands in this section automatically.
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
}