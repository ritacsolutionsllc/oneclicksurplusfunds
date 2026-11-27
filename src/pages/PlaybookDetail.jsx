import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { canAccessCounty } from '@/lib/plan';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ExternalLink, Mail, Phone, MapPin, Clock, Scale, DollarSign, Star, Lock, CheckCircle2, Lightbulb, AlertTriangle, FileCheck2 } from 'lucide-react';
import UpgradeCTA from '@/components/common/UpgradeCTA';
import DifficultyBadge from '@/components/common/DifficultyBadge';
import { getDifficulty } from '@/lib/countyDifficulty';
import { addDays, format as fmtDate } from 'date-fns';
import RelatedLessonsCard from '@/components/learn/RelatedLessonsCard';
import CountyClaimForms from '@/components/playbooks/CountyClaimForms';
import { useLessonProgressMap } from '@/hooks/useLessonProgress';
import { TOOL_TO_LESSON_SLUGS } from '@/lib/learnPlaybookLinks';

export default function PlaybookDetail() {
  const { slug } = useParams();
  const { data: user } = useCurrentUser();
  const { map: progressMap } = useLessonProgressMap(user?.email);

  // Reference catalogues — every playbook visit re-read the same 200 rows each.
  const { data: counties = [], isLoading } = useQuery({
    queryKey: ['counties'],
    queryFn: () => base44.entities.County.list('rank', 200),
    staleTime: 5 * 60 * 1000,
  });

  const { data: lessons = [] } = useQuery({
    queryKey: ['lessons'],
    queryFn: () => base44.entities.Lesson.list('order', 200),
    staleTime: 5 * 60 * 1000,
  });

  const county = counties.find((c) => c.slug === slug);

  // Related lessons: explicit slugs on county → lessons tagged with this slug → playbooks-default fallback.
  const explicitSlugs = county?.related_lesson_slugs || [];
  const explicit = explicitSlugs.map((s) => lessons.find((l) => l.slug === s)).filter(Boolean);
  const tagged = lessons.filter((l) =>
    (l.related_county_slug === county?.slug || l.related_playbook_slug === county?.slug) &&
    !explicit.includes(l)
  );
  const fallback = !explicit.length && !tagged.length
    ? TOOL_TO_LESSON_SLUGS.playbooks.map((s) => lessons.find((l) => l.slug === s)).filter(Boolean)
    : [];
  const relatedLessons = [...explicit, ...tagged, ...fallback].slice(0, 5);

  const recommendedDocs = (county?.recommended_docs || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  if (isLoading) return <div className="max-w-4xl mx-auto px-6 py-16 text-muted-foreground">Loading…</div>;
  if (!county) return (
    <div className="max-w-4xl mx-auto px-6 py-16">
      <h1 className="font-display text-3xl">County not found</h1>
      <Link to="/playbooks"><Button variant="link" className="px-0 mt-4">← All playbooks</Button></Link>
    </div>
  );

  if (!canAccessCounty(user?.plan, county.slug)) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-6 animate-fade-in">
        <Link to="/playbooks" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> All playbooks
        </Link>
        <div className="border border-border rounded-xl bg-card p-10 text-center">
          <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
          <h1 className="font-display text-3xl mt-4">{county.name}, {county.state}</h1>
          <p className="text-muted-foreground mt-2">This playbook is part of the Pro library.</p>
        </div>
        <UpgradeCTA />
      </div>
    );
  }

  const checklist = [
    `Download the latest surplus list from ${county.filing_office || 'the county office'}`,
    `Filter for surpluses above your minimum (e.g., $5,000+)`,
    `Run OSINT to locate and verify the owner`,
    `Send outreach letter / call within ${county.deadline_days || 30} days of the sale`,
    `Prepare claim package: claim form, ID, proof of ownership, notarization${county.requires_court ? ', plus court filing' : ''}`,
    `File before deadline${county.claim_deadline ? ` (${county.claim_deadline})` : ''} via ${county.filing_office || 'county filing office'}`,
    `Track status weekly until payout`,
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-10 py-12 animate-fade-in">
      <Link to="/playbooks" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6">
        <ChevronLeft className="w-4 h-4" /> All playbooks
      </Link>

      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[11px] tracking-[0.22em] uppercase text-muted-foreground">County playbook</div>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <h1 className="font-display text-4xl lg:text-5xl leading-[1.05]">{county.name}, {county.state}</h1>
            <DifficultyBadge county={county} size="lg" />
          </div>
          <p className="text-muted-foreground mt-3">
            {getDifficulty(county)?.description}
            {county.population ? ` · Pop. ${county.population.toLocaleString()}` : ''}
            {county.rank ? ` · Rank #${county.rank}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {[1,2,3,4,5].map((n) => (
            <Star key={n} className={`w-5 h-5 ${n <= (county.easy_rating || 0) ? 'fill-accent text-accent' : 'text-border'}`} />
          ))}
          <span className="text-xs text-muted-foreground ml-2">Easy rating</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-10">
        <InfoCard icon={Clock} label="Deadline" value={county.claim_deadline || `${county.deadline_days || '—'} days`} />
        <InfoCard icon={DollarSign} label="Fee cap" value={county.fee_cap != null ? `${county.fee_cap}%` : '—'} />
        <InfoCard icon={Scale} label="Court required" value={county.requires_court ? 'Yes' : 'No'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="font-display text-2xl mb-3">Rules & process</h2>
            <Card className="p-6 prose-elegant whitespace-pre-wrap text-foreground/90">
              {county.rules_text || 'No rules text on file yet.'}
            </Card>
          </section>

          <section>
            <h2 className="font-display text-2xl mb-3">Step-by-step checklist</h2>
            <Card className="p-6">
              <ol className="space-y-3">
                {checklist.map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-foreground/90 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-6 pt-5 border-t border-border">
                <Link to={buildStartClaimHref(county)}>
                  <Button className="w-full"><CheckCircle2 className="w-4 h-4 mr-2" /> Start a claim in this county</Button>
                </Link>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  We'll prefill the county, state{county.deadline_days ? `, and a ${county.deadline_days}-day deadline from today` : ''}.
                </p>
              </div>
            </Card>
          </section>

          {recommendedDocs.length > 0 && (
            <section>
              <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-primary" /> Recommended documents
              </h2>
              <Card className="p-6">
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {recommendedDocs.map((doc, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground/90">
                      <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      {doc}
                    </li>
                  ))}
                </ul>
                {county.template_bundle && (
                  <div className="mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                    Packet template: <span className="font-medium text-foreground">{county.template_bundle}</span>
                  </div>
                )}
              </Card>
            </section>
          )}

          {county.common_pitfalls && (
            <section>
              <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning" /> Common pitfalls
              </h2>
              <Card className="p-6 border-warning-soft bg-warning-soft/40 text-foreground/90 whitespace-pre-wrap">
                {county.common_pitfalls}
              </Card>
            </section>
          )}

          {county.pro_tip && (
            <section>
              <h2 className="font-display text-2xl mb-3 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-accent" /> Pro tip
              </h2>
              <Card className="p-6 border-accent/30 bg-accent/5 text-foreground/90 italic">{county.pro_tip}</Card>
            </section>
          )}

          <CountyClaimForms county={county} />

          {county.notes && (
            <section>
              <h2 className="font-display text-2xl mb-3">Operator notes</h2>
              <Card className="p-6 text-foreground/90 italic">{county.notes}</Card>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <Card className="p-6">
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-3">Official source</div>
            {county.list_url ? (
              <a href={county.list_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-start gap-2 break-words">
                <ExternalLink className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>View surplus list</span>
              </a>
            ) : <div className="text-muted-foreground text-sm">—</div>}
            {county.assessor_url && (
              <a href={county.assessor_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-start gap-2 break-words mt-3">
                <ExternalLink className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Assessor / parcel records</span>
              </a>
            )}
          </Card>

          <Card className="p-6">
            <div className="text-[11px] tracking-widest uppercase text-muted-foreground mb-3">Filing office</div>
            <div className="font-medium">{county.filing_office || '—'}</div>
            {county.office_addr && (
              <div className="flex items-start gap-2 mt-3 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" /> {county.office_addr}
              </div>
            )}
            {county.office_email && (
              <div className="flex items-center gap-2 mt-2 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <a href={`mailto:${county.office_email}`} className="text-primary hover:underline">{county.office_email}</a>
              </div>
            )}
            {county.office_phone && (
              <div className="flex items-center gap-2 mt-2 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <a href={`tel:${county.office_phone}`} className="text-primary hover:underline">{county.office_phone}</a>
              </div>
            )}
          </Card>

          {relatedLessons.length > 0 && (
            <RelatedLessonsCard
              title="Recommended lessons"
              lessons={relatedLessons}
              user={user}
              progressMap={progressMap}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

function buildStartClaimHref(county) {
  const params = new URLSearchParams();
  if (county.name) params.set('county', county.name);
  if (county.state) params.set('state', county.state);
  if (county.deadline_days) {
    const d = addDays(new Date(), county.deadline_days);
    params.set('deadline', fmtDate(d, 'yyyy-MM-dd'));
  }
  params.set('new', '1');
  return `/workspace?${params.toString()}`;
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-[11px] tracking-widest uppercase text-muted-foreground">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      <div className="font-display text-2xl mt-2">{value}</div>
    </Card>
  );
}