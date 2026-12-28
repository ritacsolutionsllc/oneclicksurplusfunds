import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';
import {
  ShieldCheck,
  AlertTriangle,
  Scale,
  BookOpen,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Mail,
  Database,
  Users,
  Lock,
} from 'lucide-react';

export default function Trust() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <div className="flex-1 max-w-4xl w-full mx-auto px-6 lg:px-10 py-12 lg:py-16 animate-fade-in">
      <div className="text-[11px] tracking-[0.24em] uppercase text-accent-foreground/80 mb-3">
        Trust & Compliance
      </div>
      <h1 className="font-display text-4xl lg:text-5xl leading-tight">
        Education first. No hype, no exploitation.
      </h1>
      <p className="text-muted-foreground mt-4 text-lg max-w-2xl">
        Surplus-funds recovery is a real, legal business — but it's also a space where scammy
        operators thrive. Here's exactly how we think about that, and how we keep this platform on
        the right side of the line.
      </p>

      {/* Data sources & official vs private */}
      <Card className="p-6 mt-10">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Database className="w-3.5 h-3.5 text-accent" /> Data sources
        </div>
        <h2 className="font-display text-2xl mt-2">Where our information comes from</h2>
        <p className="text-sm text-foreground/85 mt-2 leading-relaxed">
          The platform organizes information drawn from public records — county surplus / overage lists,
          treasurer and clerk offices, and statutory rules — together with any leads you import yourself.
          We help you structure, prioritize, and act on that information. We do not guarantee completeness
          or accuracy of any public record, and listings change frequently.
        </p>
        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          <div className="rounded-md border border-border bg-muted/30 p-4">
            <div className="text-sm font-medium text-foreground">Official free searches</div>
            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              State treasury and MissingMoney/NAUPA unclaimed-property searches are <strong>free</strong> and
              run by governments. Anyone — including claimants — can use them directly at no cost.
            </p>
          </div>
          <div className="rounded-md border border-primary/30 bg-primary/5 p-4">
            <div className="text-sm font-medium text-foreground">Private workflow software (us)</div>
            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              We're a paid research, workflow, and operations layer on top of public records — not a
              government site and not a replacement for official sources.
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
          <strong className="text-foreground/80">Always verify:</strong> confirm current county and state
          rules, fee caps, deadlines, required forms, and filing offices with official sources before acting
          on any claim. Requirements vary by jurisdiction and change over time.
        </p>
      </Card>

      {/* Documents, security & recordkeeping */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Lock className="w-3.5 h-3.5 text-accent" /> Documents, privacy & recordkeeping
        </div>
        <h2 className="font-display text-2xl mt-2">How your work is stored and tracked</h2>
        <ul className="mt-3 space-y-2 text-sm text-foreground/85">
          {[
            'Your claims, leads, documents, and outreach are scoped to your account.',
            'Agreements and outreach are timestamped and logged on each claim\'s activity timeline.',
            'Uploaded files are stored securely and linked to the relevant claim record.',
            'You control your data — export or remove records as you manage your pipeline.',
          ].map((line) => (
            <li key={line} className="flex gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Who this is for */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Users className="w-3.5 h-3.5 text-accent" /> Fit
        </div>
        <h2 className="font-display text-2xl mt-2">Who this is for — and who it isn't</h2>
        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          <div className="rounded-md border border-accent/40 bg-accent/5 p-4">
            <div className="text-sm font-medium text-foreground">Built for</div>
            <ul className="text-sm mt-2 space-y-1.5 text-foreground/80 list-disc pl-5">
              <li>Solo surplus-funds / overage operators</li>
              <li>Recovery professionals and claim processors</li>
              <li>Small agencies and teams</li>
              <li>Motivated DIY users learning the process</li>
            </ul>
          </div>
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4">
            <div className="text-sm font-medium text-foreground">Not the right fit if</div>
            <ul className="text-sm mt-2 space-y-1.5 text-foreground/80 list-disc pl-5">
              <li>You want a government site or free official search only</li>
              <li>You expect guaranteed earnings or "get rich" outcomes</li>
              <li>You need legal representation or formal legal advice</li>
              <li>You won't verify county/state rules before filing</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Anti-scam section */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <AlertTriangle className="w-3.5 h-3.5 text-accent" /> Anti-scam stance
        </div>
        <h2 className="font-display text-2xl mt-2">How we're different from bad actors</h2>
        <p className="text-sm text-muted-foreground mt-2">
          State consumer-protection agencies regularly warn about surplus-funds scams — high-pressure
          finders, exploitative fee splits, and promises of fast money. We built this platform as a
          direct response to that. Here's the contrast:
        </p>

        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-destructive">
              <XCircle className="w-4 h-4" /> Common scam patterns
            </div>
            <ul className="text-sm mt-2 space-y-1.5 text-foreground/80 list-disc pl-5">
              <li>Charging 40–50% finder fees with no fee cap disclosure</li>
              <li>Pressuring owners to sign on the spot</li>
              <li>Hiding that the claimant could file directly for free</li>
              <li>"Guaranteed" income claims and turnkey promises</li>
              <li>Vague paperwork with no statutory references</li>
            </ul>
          </div>
          <div className="rounded-md border border-accent/40 bg-accent/5 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
              <CheckCircle2 className="w-4 h-4 text-accent" /> What we teach & enforce
            </div>
            <ul className="text-sm mt-2 space-y-1.5 text-foreground/80 list-disc pl-5">
              <li>Surface each county's statutory fee cap in every playbook</li>
              <li>Always disclose the free, direct-file option to claimants</li>
              <li>Encourage cooling-off windows on signed agreements</li>
              <li>Modest, realistic timelines — no "make $10k this week" pitches</li>
              <li>Cite statutes, deadlines, and filing offices in our materials</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Non-legal-advice */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <Scale className="w-3.5 h-3.5 text-accent" /> Non-legal-advice disclaimer
        </div>
        <h2 className="font-display text-2xl mt-2">We are not a law firm.</h2>
        <p className="text-sm text-foreground/85 mt-2 leading-relaxed">
          OneClick Surplus Funds is an <strong>education and operations platform</strong>. We are not
          attorneys, we do not represent you, and nothing in this app — including playbooks, lessons,
          checklists, generated agreements, or AI responses — is legal advice. State laws governing
          surplus-funds recovery vary significantly, and individual claims often involve title,
          probate, or lien issues that require professional judgment.
        </p>
        <p className="text-sm text-foreground/85 mt-3 leading-relaxed">
          Use this platform to <strong>understand the process, organize your work, and execute
          efficiently</strong>. Use a licensed attorney when the situation calls for one.
        </p>
      </Card>

      {/* When to talk to an attorney */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <BookOpen className="w-3.5 h-3.5 text-accent" /> When to talk to an attorney
        </div>
        <h2 className="font-display text-2xl mt-2">Don't go it alone if any of these apply</h2>
        <ul className="mt-3 space-y-2 text-sm text-foreground/85">
          {[
            'The rightful claimant is deceased and the estate has not been probated.',
            'There are competing claimants (heirs, ex-spouses, co-owners, lienholders).',
            'The claim requires a court motion, hearing, or judicial release of funds.',
            'A title defect, unrecorded interest, or fraud allegation surfaces during research.',
            'Your fee agreement is being challenged or the claimant wants to rescind.',
            'A county or state attorney general contacts you about your practices.',
          ].map((line) => (
            <li key={line} className="flex gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground mt-4">
          When in doubt, refer the claimant to local counsel — or partner with one. It protects them,
          it protects you, and it protects the legitimacy of the recovery industry.
        </p>
      </Card>

      {/* Official references */}
      <Card className="p-6 mt-6">
        <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5 text-accent" /> Reading from official sources
        </div>
        <h2 className="font-display text-2xl mt-2">Trust the agencies, not the gurus</h2>
        <p className="text-sm text-foreground/85 mt-2">
          We point users toward primary sources whenever possible — state treasurer unclaimed-property
          divisions, county treasurer/clerk offices, and consumer-protection bulletins. These links
          are general public-interest starting points; always check your own state's current guidance.
        </p>
        <div className="grid sm:grid-cols-2 gap-2 mt-4 text-sm">
          <ExtLink href="https://www.usa.gov/unclaimed-money" label="USA.gov: Unclaimed money" />
          <ExtLink href="https://unclaimed.org/" label="NAUPA — State unclaimed property" />
          <ExtLink href="https://consumer.ftc.gov/" label="FTC Consumer Advice" />
          <ExtLink href="https://www.naag.org/" label="National Assoc. of Attorneys General" />
        </div>
      </Card>

      {/* CTA */}
      <Card className="mt-10 p-6 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground border-0">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary-foreground/80">
              <Mail className="w-3.5 h-3.5" /> Questions?
            </div>
            <div className="font-display text-2xl mt-2">Have a compliance concern?</div>
            <p className="text-sm text-primary-foreground/80 mt-2 max-w-md">
              If you've spotted bad behavior — by another operator or in our own materials — tell us.
              We take it seriously.
            </p>
          </div>
          <div className="flex gap-2">
            <Link to="/contact">
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90">
                Contact our team
              </Button>
            </Link>
          </div>
        </div>
      </Card>
      </div>
      <AppFooter />
    </div>
  );
}

function ExtLink({ href, label }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 p-3 rounded-md border border-border hover:bg-muted/40 transition-colors"
    >
      <ExternalLink className="w-3.5 h-3.5 text-accent" />
      <span className="text-foreground/85">{label}</span>
    </a>
  );
}