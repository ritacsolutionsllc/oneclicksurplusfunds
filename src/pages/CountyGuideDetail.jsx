import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PublicNav from '@/components/public/PublicNav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ChevronLeft, ExternalLink, MapPin, Phone, Mail, Scale, Clock, FileText, Lock, Users,
  CheckCircle2, AlertTriangle, Loader2, BookOpen, ShieldCheck,
} from 'lucide-react';
import { DIFFICULTY, AGENT_ACCESS, CLAIM_ROUTE, LIST_FORMAT } from '@/components/countyguides/meta';
import { cn } from '@/lib/utils';

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—');

function Section({ icon: Icon, title, children }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-semibold text-foreground flex items-center gap-2 mb-3"><Icon className="w-4 h-4 text-muted-foreground" />{title}</h2>
      {children}
    </section>
  );
}

function Walkthrough({ guide }) {
  const { user, isLoadingAuth } = useAuth();
  const { data, error, isLoading } = useQuery({
    queryKey: ['county-walkthrough', guide.slug, user?.id],
    enabled: !!user && guide.walkthrough_step_count > 0,
    retry: false,
    queryFn: async () => (await base44.functions.invoke('getCountyWalkthrough', { slug: guide.slug })).data,
  });

  if (!guide.walkthrough_step_count) return null;
  const status = error?.response?.status;
  const locked = !user || status === 402;

  return (
    <Section icon={BookOpen} title={`Step-by-step walkthrough (${guide.walkthrough_step_count} steps)`}>
      {(isLoadingAuth || (user && isLoading)) && (
        <div className="flex items-center gap-2 text-muted-foreground text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading walkthrough…</div>
      )}

      {!isLoadingAuth && locked && (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <Lock className="w-6 h-6 mx-auto text-muted-foreground" />
          <p className="font-medium text-foreground mt-2">Included with paid membership</p>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            The full {guide.walkthrough_step_count}-step filing walkthrough for {guide.county_name} County — forms, documents,
            submission, court steps and follow-up, each linked to the official source.
          </p>
          <div className="flex justify-center gap-2 mt-4">
            {!user
              ? <Button onClick={() => base44.auth.redirectToLogin(window.location.href)}>Sign in</Button>
              : <Button asChild><Link to="/pricing">View plans</Link></Button>}
          </div>
        </div>
      )}

      {user && error && status !== 402 && (
        <p className="text-sm text-rose-600">Couldn't load the walkthrough. Please try again later.</p>
      )}

      {data?.steps && (
        <>
          <ol className="space-y-4">
            {data.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-semibold flex items-center justify-center">{i + 1}</span>
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{s.title}</p>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{s.body}</p>
                  {s.source_url && (
                    <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary inline-flex items-center gap-1 mt-1 hover:underline">
                      Official source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
          {data.pitfalls?.length > 0 && (
            <div className="mt-5 rounded-lg bg-amber-500/10 border border-amber-500/30 p-4">
              <p className="font-medium text-amber-800 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" />Common pitfalls</p>
              <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-amber-900">{data.pitfalls.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-4">Walkthrough verified {fmtDate(data.verified_at)}.</p>
        </>
      )}
    </Section>
  );
}

export default function CountyGuideDetail() {
  const { slug } = useParams();
  const { data: guide, isLoading, isError } = useQuery({
    queryKey: ['county-guide', slug],
    queryFn: async () => (await base44.entities.CountyGuide.filter({ slug, is_published: true }, '-updated_date', 1))[0] || null,
  });

  if (isLoading) {
    return <div className="min-h-screen bg-background"><PublicNav /><div className="max-w-4xl mx-auto px-4 py-16 flex items-center gap-2 text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div></div>;
  }
  if (isError || !guide) {
    return (
      <div className="min-h-screen bg-background"><PublicNav />
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <p className="text-foreground font-medium">County guide not found.</p>
          <Link to="/county-guides" className="text-primary text-sm hover:underline mt-2 inline-block">Back to all counties</Link>
        </div>
      </div>
    );
  }

  const d = DIFFICULTY[guide.difficulty];
  const agent = AGENT_ACCESS[guide.agent_access];

  return (
    <div className="min-h-screen bg-background">
      <PublicNav />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
        <Link to="/county-guides" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4" />All county guides</Link>

        <header>
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full border', d?.className)}>{d?.label} to claim</span>
            <Badge variant="outline" className="gap-1"><Scale className="w-3 h-3" />{CLAIM_ROUTE[guide.claim_route]}</Badge>
            <Badge variant="outline" className="gap-1"><Users className="w-3 h-3" />{agent?.label}</Badge>
          </div>
          <h1 className="font-display text-3xl text-foreground mt-3">{guide.county_name} County, {guide.state}</h1>
          <p className="text-muted-foreground mt-1">{guide.holding_office}</p>
          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" />Verified against official sources {fmtDate(guide.verified_at)}</p>
        </header>

        <div className="grid md:grid-cols-2 gap-5">
          <Section icon={Scale} title="Why this difficulty">
            <p className="text-sm text-muted-foreground mb-2">{d?.blurb}</p>
            <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">{(guide.difficulty_reasons || []).map((r, i) => <li key={i}>{r}</li>)}</ul>
          </Section>
          <Section icon={Clock} title="Deadline">
            <p className="text-sm text-foreground">{guide.deadline_summary || 'Not published — confirm with the office.'}</p>
            {guide.statute_citation && (
              <p className="text-xs text-muted-foreground mt-2">
                {guide.statute_url ? <a href={guide.statute_url} target="_blank" rel="noopener noreferrer" className="hover:underline inline-flex items-center gap-1">{guide.statute_citation}<ExternalLink className="w-3 h-3" /></a> : guide.statute_citation}
              </p>
            )}
          </Section>
        </div>

        <Section icon={CheckCircle2} title="What's required">
          <ul className="space-y-2">
            {(guide.requirements || []).map((r, i) => (
              <li key={i} className="flex gap-2 text-sm text-foreground"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{r}</li>
            ))}
          </ul>
          {guide.fees_note && <p className="text-sm text-muted-foreground mt-3"><span className="font-medium text-foreground">Fees: </span>{guide.fees_note}</p>}
          {guide.claim_form_url && (
            <a href={guide.claim_form_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary mt-3 hover:underline">
              <FileText className="w-4 h-4" />{guide.claim_form_name || 'Official claim form'}<ExternalLink className="w-3 h-3" />
            </a>
          )}
        </Section>

        <Section icon={Users} title="Third parties & recovery agents">
          <p className="text-sm text-foreground">{guide.agent_access_note || agent?.note}</p>
        </Section>

        <div className="grid md:grid-cols-2 gap-5">
          <Section icon={FileText} title="Surplus list">
            <p className="text-sm text-foreground">{LIST_FORMAT[guide.list_format] || '—'}{guide.list_as_of ? ` · as of ${guide.list_as_of}` : ''}</p>
            {guide.list_format && !['request_only', 'none_found'].includes(guide.list_format) && (
              <p className="text-xs text-muted-foreground mt-1">{guide.list_has_owner_names ? 'Includes owner/defendant names.' : 'Lists case/parcel and amount only — owner names must be looked up.'}</p>
            )}
            {guide.list_url && <a href={guide.list_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary inline-flex items-center gap-1 mt-2 hover:underline">Open official list<ExternalLink className="w-3 h-3" /></a>}
          </Section>
          <Section icon={MapPin} title="Holding office">
            <div className="space-y-1.5 text-sm text-foreground">
              <p>{guide.holding_office}</p>
              {guide.office_address && <p className="text-muted-foreground">{guide.office_address}</p>}
              {guide.office_phone && <p className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-muted-foreground" />{guide.office_phone}</p>}
              {guide.office_email && <p className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-muted-foreground" />{guide.office_email}</p>}
              {guide.office_url && <a href={guide.office_url} target="_blank" rel="noopener noreferrer" className="text-primary inline-flex items-center gap-1 hover:underline">Office website<ExternalLink className="w-3 h-3" /></a>}
            </div>
          </Section>
        </div>

        <Walkthrough guide={guide} />

        <Section icon={ShieldCheck} title="Official sources">
          <ul className="space-y-1.5">
            {(guide.sources || []).map((s, i) => (
              <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary inline-flex items-center gap-1 hover:underline">{s.label}<ExternalLink className="w-3 h-3" /></a></li>
            ))}
          </ul>
        </Section>

        <p className="text-xs text-muted-foreground">Informational only, not legal advice. Confirm current requirements with the holding office before filing.</p>
      </main>
    </div>
  );
}
