import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { GraduationCap, Search, Microscope, Briefcase, Sparkles } from 'lucide-react';

export default function About() {
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-12 lg:py-16 animate-fade-in">
      <div className="text-[11px] tracking-[0.24em] uppercase text-accent-foreground/80 mb-3">
        About
      </div>
      <h1 className="font-display text-4xl lg:text-5xl leading-tight">
        We help everyday people recover unclaimed surplus funds.
      </h1>

      <div className="prose prose-elegant max-w-none mt-8 text-foreground/90 space-y-5 text-lg leading-relaxed">
        <p>
          <strong>OneClickIT SurplusFunds</strong> is an end-to-end training and operations platform for the
          surplus-funds recovery business. When a property is sold at a tax or mortgage foreclosure
          auction for more than the debt owed, the leftover money — the <em>surplus</em> — legally
          belongs to the previous owner. In practice, that money sits in county accounts for months
          or years because owners never realize it's there. Our platform teaches recovery
          professionals how to find those funds, locate the rightful claimant, and shepherd a
          legally compliant claim through to a paid check.
        </p>
        <p>
          We built this for two kinds of people. The first is the <strong>new recovery agent</strong> —
          someone who's heard about surplus funds, wants a real business, and needs structured
          schooling, county-by-county playbooks, and tooling that doesn't fall over the moment they
          pick up their first lead. The second is the <strong>experienced operator</strong> who's tired of
          duct-taping spreadsheets, skip-trace credits, and PDF agreements together — and wants one
          system that runs research, claim management, owner outreach, signing, and submission in
          a single workspace.
        </p>
        <p>
          Inside the app you'll find a full curriculum in the Learn section, deep
          county playbooks, a Lead Finder for surplus opportunities, an OSINT Research Lab for
          locating owners, and a guided Workspace that walks each claim from research through paid.
          Everything connects: a lead becomes a claim, a claim launches an Enformion lookup, a
          verified contact becomes a claimant, an agreement gets sent for e-signature, and the
          system tracks deadlines and progress along the way.
        </p>
        <p>
          OneClickIT SurplusFunds is built and operated by the team at <strong>OneClickIT</strong>, a
          small studio focused on software for niche, high-margin service businesses. We're
          practitioners as much as developers — every feature in this app started as a friction
          point we hit ourselves while working real surplus claims.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-12">
        <Pillar icon={GraduationCap} title="Learn" desc="Structured curriculum & playbooks" />
        <Pillar icon={Search} title="Find" desc="Lead Finder across counties" />
        <Pillar icon={Microscope} title="Research" desc="OSINT skip-tracing built in" />
        <Pillar icon={Briefcase} title="Recover" desc="Claim workspace end-to-end" />
      </div>

      <Card className="mt-10 p-6 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
              <Sparkles className="w-3.5 h-3.5" /> Get started
            </div>
            <div className="font-display text-2xl mt-2">Ready to recover your first claim?</div>
            <p className="text-sm text-primary-foreground/80 mt-2 max-w-md">
              Tour the platform on the free plan or jump straight into Pro with the full toolset.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/contact">
              <Button variant="outline" className="bg-transparent border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10">
                Contact us
              </Button>
            </Link>
            <Link to="/upgrade">
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
                See plans
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Pillar({ icon: Icon, title, desc }) {
  return (
    <Card className="p-4">
      <Icon className="w-5 h-5 text-accent" />
      <div className="font-display text-lg mt-2 leading-tight">{title}</div>
      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
    </Card>
  );
}