import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { trackEvent, EVENTS } from '@/lib/analytics';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Search,
  MapPin,
  DollarSign,
  Calendar,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { format } from 'date-fns';

export default function ClaimantLookup() {
  const [parcelId, setParcelId] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null); // { found, surplus_amount, county_name, state, deadline_date, lead_id, match_count }
  const [lookupError, setLookupError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleLookup = async (e) => {
    e?.preventDefault();
    const parcel = parcelId.trim();
    if (!parcel) {
      setLookupError('Enter your parcel ID to check for surplus funds.');
      return;
    }
    setChecking(true);
    setLookupError(null);
    setResult(null);
    setShowForm(false);
    setSubmitted(false);
    trackEvent(EVENTS.CLAIMANT_LOOKUP, { has_state: !!stateCode.trim() });
    try {
      const res = await base44.functions.invoke('checkParcelSurplus', {
        parcel_id: parcel,
        state: stateCode.trim() || undefined,
      });
      const data = res?.data || {};
      if (data.error) {
        setLookupError(data.error);
      } else {
        setResult(data);
        if (data.found) setShowForm(true);
      }
    } catch (err) {
      setLookupError('Could not check right now. Please try again in a moment.');
    } finally {
      setChecking(false);
    }
  };

  const handleSubmitInquiry = async (e) => {
    e?.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      setSubmitError('Your name and email are required so we can reach you.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    trackEvent(EVENTS.CLAIMANT_INQUIRY_SUBMITTED, {
      matched: !!result?.found,
      has_phone: !!form.phone.trim(),
    });
    try {
      const res = await base44.functions.invoke('submitClaimantInquiry', {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        parcel_id: parcelId.trim(),
        lead_id: result?.lead_id || undefined,
        matched: result?.found
          ? {
              surplus_amount: result.surplus_amount,
              county_name: result.county_name,
              state: result.state,
              deadline_date: result.deadline_date,
            }
          : null,
      });
      const data = res?.data || {};
      if (data.error) {
        setSubmitError(data.error);
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setSubmitError('Could not submit right now. Please try again or call us.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />

      {/* Hero + lookup */}
      <section className="bg-hero-gradient border-b border-border">
        <div className="max-w-3xl mx-auto px-6 lg:px-10 py-14 lg:py-20 text-center">
          <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase text-primary mb-4">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft" />
            Free Parcel Lookup
          </div>
          <h1 className="font-display text-4xl lg:text-5xl leading-[1.05] text-foreground">
            Look for surplus funds on your property
          </h1>
          <p className="text-muted-foreground mt-4 text-lg leading-relaxed max-w-2xl mx-auto">
            After a tax sale or foreclosure, counties often hold excess proceeds that belong to the
            former owner. Enter your parcel ID to look for a possible match in our records. It's
            free. Only the county or court can confirm whether you're entitled to the money.
          </p>

          <form onSubmit={handleLookup} className="mt-8 max-w-xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_auto] gap-3 items-end">
              <div className="text-left">
                <Label htmlFor="parcel" className="text-xs text-muted-foreground">
                  Parcel ID / APN
                </Label>
                <Input
                  id="parcel"
                  value={parcelId}
                  onChange={(e) => setParcelId(e.target.value)}
                  placeholder="e.g. 123-456-789"
                  className="mt-1"
                />
              </div>
              <div className="text-left">
                <Label htmlFor="st" className="text-xs text-muted-foreground">
                  State (optional)
                </Label>
                <Input
                  id="st"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value.toUpperCase().slice(0, 2))}
                  placeholder="TX"
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={checking} className="h-9">
                {checking ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Checking…
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-1.5" /> Check
                  </>
                )}
              </Button>
            </div>
            {lookupError && (
              <p role="alert" className="text-destructive text-sm mt-3 flex items-center justify-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {lookupError}
              </p>
            )}
          </form>

          <div className="mt-6 flex items-center justify-center gap-5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Secure & confidential
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Not a government website
            </span>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 lg:px-10 py-10 space-y-8">
        {/* Result */}
        {result?.found && (
          <Card className="p-6 lg:p-8 border-success-soft bg-success-soft/10 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-success-soft flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <div className="flex-1">
                <div className="text-[11px] tracking-widest uppercase text-success font-semibold">
                  Possible match
                </div>
                <h2 className="font-display text-2xl mt-1">
                  Our records list a surplus for this parcel
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  This is a database match, not a decision that you're owed money. The amount may have
                  changed, and other people may have a claim. Check with the county, and ask about its filing deadline.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              <DetailRow icon={DollarSign} label="Listed surplus" value={formatAmount(result.surplus_amount)} tone="success" />
              <DetailRow icon={MapPin} label="County" value={[result.county_name, result.state].filter(Boolean).join(', ') || '—'} />
              {result.sale_date && <DetailRow icon={Calendar} label="Sale date" value={format(new Date(result.sale_date), 'MMM d, yyyy')} />}
              {result.deadline_date && <DetailRow icon={Calendar} label="Listed deadline" value={format(new Date(result.deadline_date), 'MMM d, yyyy')} tone="warning" />}
            </div>
          </Card>
        )}

        {result && !result.found && (
          <Card className="p-6 lg:p-8 animate-fade-in">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-xl">No surplus funds found for this parcel</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  We don't have a matching record. That doesn't mean there isn't one, because we don't cover
                  every county. Ask the county directly, or leave your details and we'll contact you if a record appears.
                </p>
              </div>
            </div>
            {!showForm && (
              <Button className="mt-5" onClick={() => setShowForm(true)}>
                Still want to be notified <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            )}
          </Card>
        )}

        {/* Contact capture */}
        {showForm && !submitted && (
          <Card className="p-6 lg:p-8 animate-fade-in">
            <h2 className="font-display text-2xl">
              {result?.found ? 'Ask for help with this match' : 'Get notified'}
            </h2>
            <p className="text-muted-foreground text-sm mt-1 mb-5">
              {result?.found
                ? 'A recovery specialist can contact you about this record. They may charge a fee. You can also file with the county yourself.'
                : "Leave your details — we'll contact you if surplus funds are identified on your parcel."}
            </p>
            <form onSubmit={handleSubmitInquiry} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="text-left">
                  <Label htmlFor="fn">Full name</Label>
                  <Input id="fn" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1" placeholder="Jane Doe" />
                </div>
                <div className="text-left">
                  <Label htmlFor="em">Email</Label>
                  <Input id="em" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1" placeholder="jane@example.com" />
                </div>
              </div>
              <div className="text-left">
                <Label htmlFor="ph">Phone (optional)</Label>
                <Input id="ph" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 max-w-xs" placeholder="(555) 123-4567" />
              </div>
              {submitError && (
                <p role="alert" className="text-destructive text-sm flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" /> {submitError}
                </p>
              )}
              <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Submitting…
                  </>
                ) : (
                  <>
                    {result?.found ? 'Request a call' : 'Notify me'} <ArrowRight className="w-4 h-4 ml-1.5" />
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Your information is kept confidential and only used to
                contact you about surplus funds on this parcel.
              </p>
            </form>
          </Card>
        )}

        {submitted && (
          <Card className="p-6 lg:p-8 border-success-soft bg-success-soft/10 animate-fade-in text-center">
            <CheckCircle2 className="w-10 h-10 text-success mx-auto mb-3" />
            <h2 className="font-display text-2xl">Thank you — we've got it</h2>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto">
              {result?.found
                ? 'A recovery specialist will contact you about this record. You are not committed to anything.'
                : "We'll reach out if surplus funds are identified on your parcel."}
            </p>
            <Link to="/" className="inline-block mt-5">
              <Button variant="outline">Back to home</Button>
            </Link>
          </Card>
        )}

        {/* How it works */}
        {!result && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { n: 1, t: 'Enter your parcel ID', d: 'Find it on your property tax bill or county assessor site.' },
              { n: 2, t: 'We check our records', d: 'We match against surplus funds data from county tax sales and foreclosures.' },
              { n: 3, t: "Confirm with the county", d: 'A match is a starting point. The county or court decides who is entitled.' },
            ].map((s) => (
              <Card key={s.n} className="p-5">
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-display text-sm flex items-center justify-center mb-3">
                  {s.n}
                </div>
                <div className="font-medium">{s.t}</div>
                <p className="text-sm text-muted-foreground mt-1">{s.d}</p>
              </Card>
            ))}
          </section>
        )}
      </main>

      <AppFooter />
    </div>
  );
}

function formatAmount(n) {
  if (n == null || isNaN(Number(n))) return '—';
  return `$${Number(n).toLocaleString()}`;
}

function DetailRow({ icon: Icon, label, value, tone }) {
  const text = tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : 'text-foreground';
  return (
    <div className="flex items-start gap-3">
      <Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : 'text-muted-foreground'}`} />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`font-medium mt-0.5 ${text}`}>{value}</div>
      </div>
    </div>
  );
}