import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Map, Microscope, FileText, Sparkles, Users, Video, Briefcase, GraduationCap, ArrowRight, Zap } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { hasProAccess } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProLocked from '@/components/pro/ProLocked';
import ProBenefitCard from '@/components/pro/ProBenefitCard';
import SuggestionBox from '@/components/pro/SuggestionBox';
import { Card } from '@/components/ui/card';

const BENEFITS = [
  {
    icon: Map,
    title: 'County Packet Generator',
    description: 'Auto-generate county-specific checklists, filing instructions, and document readiness reports for CA and FL counties.',
    to: '/packet-generator',
    cta: 'Open Packet Generator',
    badge: 'New',
  },
  {
    icon: Briefcase,
    title: 'Document Upload + OCR',
    description: 'Upload supporting documents, run AI extraction, and get instant verification status against county requirements.',
    to: '/packet-generator',
    cta: 'Upload Documents',
    badge: 'New',
  },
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
    title: 'Claim Workspace',
    description: 'Track every claim through your pipeline with Kanban, deadlines, auto-tasks, and fee agreement signing.',
    to: '/workspace',
    cta: 'Open Workspace',
  },
  {
    icon: FileText,
    title: 'Templates Library',
    description: 'Outreach emails, SMS scripts, voicemails, fee agreements, POAs, and county letters.',
    to: '/templates',
    cta: 'Open Templates',
  },
  {
    icon: Sparkles,
    title: 'Pro Tips',
    description: 'Weekly 1–2 minute posts: county quirks, OSINT tricks, letter phrasing that gets approved.',
    to: '/pro/tips',
    cta: 'Open archive',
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
  const userIsPro = hasProAccess(user?.plan);

  const { data: tips = [] } = useQuery({
    queryKey: ['pro-tips'],
    queryFn: () => base44.entities.ProTip.filter({ is_draft: false }, 'week', 100),
    enabled: userIsPro,
    // Weekly editorial content, read-only here.
    staleTime: 5 * 60 * 1000,
  });
  const latestTip = tips.length > 0 ? tips[tips.length - 1] : null;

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
        {latestTip && (
          <section>
            <div className="mb-5 flex items-end justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-display text-2xl leading-tight">This week</h2>
                <p className="text-muted-foreground text-sm mt-1">Latest Pro Tip — new one drops every Monday.</p>
              </div>
              <Link to="/pro/tips" className="text-sm text-primary flex items-center gap-1">
                See all tips <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <Link to={`/pro/tips/${latestTip.slug}`} className="block">
              <Card className="p-6 bg-gradient-to-br from-accent/5 to-background border-accent/30 hover:shadow-md transition-all cursor-pointer">
                <div className="text-[11px] tracking-[0.22em] uppercase text-accent-foreground/80 mb-2">
                  {latestTip.type === 'video' ? 'Video' : 'Pro Tip'} · Week {latestTip.week}
                  {latestTip.duration_label && <span className="normal-case tracking-normal text-muted-foreground"> · {latestTip.duration_label}</span>}
                </div>
                <h3 className="font-display text-2xl leading-tight">{latestTip.title}</h3>
                {latestTip.hook && <p className="text-muted-foreground mt-2 max-w-2xl">{latestTip.hook}</p>}
                <div className="text-xs text-primary flex items-center gap-1 mt-4">
                  Read this tip <ArrowRight className="w-3 h-3" />
                </div>
              </Card>
            </Link>
          </section>
        )}

        {/* What's new */}
        <section>
          <div className="mb-5 flex items-end justify-between gap-3 flex-wrap">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.22em] uppercase text-success mb-1">
                <Zap className="w-3 h-3" /> Just shipped
              </div>
              <h2 className="font-display text-2xl leading-tight">Document Intake System</h2>
              <p className="text-muted-foreground text-sm mt-1">Upload county documents, run AI-powered OCR extraction, and verify document readiness before packet generation.</p>
            </div>
            <Link to="/packet-generator" className="text-sm text-primary flex items-center gap-1 whitespace-nowrap">
              Try it now <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { title: 'Upload & Classify', desc: 'PDF, JPG, PNG, TIFF — drag-and-drop with auto document type detection.' },
              { title: 'AI OCR Extraction', desc: 'Extract names, parcel numbers, dates, notary indicators, and lien amounts from uploaded files.' },
              { title: 'Readiness Verification', desc: 'Auto-match uploads against county requirements. See exactly what\'s missing before submitting.' },
            ].map(item => (
              <div key={item.title} className="rounded-lg border border-success-soft bg-success-soft/40 p-4">
                <div className="text-sm font-semibold text-foreground mb-1">{item.title}</div>
                <div className="text-xs text-muted-foreground">{item.desc}</div>
              </div>
            ))}
          </div>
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

        {/* Suggestion box */}
        <SuggestionBox />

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