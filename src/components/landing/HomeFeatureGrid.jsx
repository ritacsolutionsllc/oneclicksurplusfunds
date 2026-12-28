import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import {
  BarChart3, Bell, Briefcase, FileText, Fingerprint, FolderCheck, Map, PenLine, Search, Send, Shield, Users,
} from 'lucide-react';

// `plan` is the first plan that includes the feature. Keep it in step with the PlanGate routes in App.jsx.
const FEATURES = [
  { icon: Briefcase, plan: 'Free', title: 'Claim pipeline', text: 'Move claims through four phases on a board, with detailed statuses inside each claim.' },
  { icon: FolderCheck, plan: 'Free', title: 'Document tracking', text: 'See which agreements, IDs, and filings a claim still needs.' },
  { icon: BarChart3, plan: 'Free', title: 'Performance dashboard', text: 'Pipeline value, recovery totals, and recent activity.' },
  { icon: Bell, plan: 'Free', title: 'Deadline alerts', text: 'Claims with a deadline coming up are flagged in your workspace.' },
  { icon: Search, plan: 'Starter', title: 'Lead Finder', text: 'Surplus leads from published county lists. Filter by state, amount, and difficulty.' },
  { icon: Shield, plan: 'Starter', title: 'Claimant status portal', text: 'Share a private link so a claimant can follow their case without an account.' },
  { icon: Fingerprint, plan: 'Pro', title: 'OSINT & skip tracing', text: 'Research tools to help find and verify owners and heirs.' },
  { icon: FileText, plan: 'Pro', title: 'Document generator', text: 'Fill fee agreements and claim letters from claim data, then review and download.' },
  { icon: PenLine, plan: 'Pro', title: 'E-signatures', text: 'Send an agreement and collect the signature online.' },
  { icon: Send, plan: 'Pro', title: 'Outreach', text: 'Templates for letters, calls, and email, with contact history on each claim.' },
  { icon: Map, plan: 'Pro', title: 'County playbooks', text: 'Filing notes, documents, and deadlines for covered counties. Confirm them with the county before you file.' },
  { icon: Users, plan: 'Agency', title: 'Team workspace', text: 'Shared claims, chat, and roles for up to 5 people, or 15 on Agency Plus.' },
];

export default function HomeFeatureGrid() {
  return (
    <section className="px-5 lg:px-10 py-12 lg:py-16">
      <div className="max-w-7xl mx-auto">
        <h2 className="sr-only">Features by plan</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <Card key={f.title} className="p-6">
              <div className="flex items-start justify-between gap-3 mb-3">
                <f.icon className="w-6 h-6 text-primary" aria-hidden="true" />
                <span className="text-xs font-medium text-muted-foreground">{f.plan === 'Agency' ? 'Agency plans' : `${f.plan} and up`}</span>
              </div>
              <h3 className="font-display text-xl text-foreground mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.text}</p>
            </Card>
          ))}
        </div>
        <p className="text-center mt-8">
          <Link to="/pricing" className="text-primary font-medium underline underline-offset-2">Compare plans and prices</Link>
        </p>
      </div>
    </section>
  );
}
