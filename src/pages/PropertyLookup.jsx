import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageHeader from '@/components/common/PageHeader';
import { Search, Loader2, Building2, MapPin, DollarSign, FileText, Home, ShieldAlert, ExternalLink, BadgeCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function PropertyLookup() {
  const [params] = useSearchParams();
  const [address, setAddress] = useState('');
  const [parcelId, setParcelId] = useState('');
  const [county, setCounty] = useState('');
  const [state, setState] = useState('');
  const [linkedLeadId, setLinkedLeadId] = useState(null);
  const [linkedClaimId, setLinkedClaimId] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const leadId = params.get('lead_id');
    const claimId = params.get('claim_id');
    if (leadId) {
      setLinkedLeadId(leadId);
      base44.entities.SurplusLead.get(leadId).then((l) => {
        if (!l) return;
        setAddress(l.property_addr || l.address || '');
        setState(l.state || '');
        setCounty(l.county_name || '');
        if (l.parcel_id || l.parcel_number) setParcelId(l.parcel_id || l.parcel_number);
      }).catch(() => {});
    } else if (claimId) {
      setLinkedClaimId(claimId);
      base44.entities.Claim.get(claimId).then((c) => {
        if (!c) return;
        setAddress(c.property_addr || '');
        setState(c.state || '');
        setCounty(c.county_name || '');
        if (c.apn || c.parcel_id) setParcelId(c.apn || c.parcel_id);
      }).catch(() => {});
    } else {
      if (params.get('address')) setAddress(params.get('address'));
      if (params.get('parcel_id')) setParcelId(params.get('parcel_id'));
      if (params.get('state')) setState(params.get('state'));
      if (params.get('county')) setCounty(params.get('county'));
    }
  }, []);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const res = await base44.functions.invoke('propertyLookup', payload);
      return res.data;
    },
    onSuccess: (data) => {
      setResult(data);
      const p = data?.property;
      if (!p || (!p.owner_name && !p.site_address && !p.parcel_id)) {
        toast.info('No public record found. Try a different address or parcel ID.');
      }
    },
    onError: (err) => {
      const apiErr = err?.response?.data;
      toast.error(apiErr?.message || apiErr?.error || err.message || 'Lookup failed');
    },
  });

  const submit = (e) => {
    e.preventDefault();
    if (!address && !parcelId) {
      toast.error('Enter a street address or parcel ID');
      return;
    }
    mutation.mutate({ address, parcel_id: parcelId, county, state, linked_lead_id: linkedLeadId, linked_claim_id: linkedClaimId });
  };

  const p = result?.property;
  const hostname = (s) => { try { return new URL(s).hostname; } catch (_) { return s; } };

  return (
    <>
      <PageHeader
        eyebrow="OSINT · Property Records"
        title="Property & Owner Lookup"
        description="Pull public property and ownership records from county assessor and recorder sources to verify a claimant's ownership before you file."
      />

      <div className="max-w-5xl mx-auto px-6 lg:px-10 py-8 space-y-6 animate-fade-in">
        <Card className="p-4 bg-secondary/40 border-secondary">
          <div className="flex items-start gap-3 text-sm">
            <ShieldAlert className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-muted-foreground">
              Preliminary public-record data, compiled from web sources. Always confirm ownership with the official county assessor or recorder before filing a claim.
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Street address</Label>
                <Input placeholder="123 Main St, Miami, FL" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Parcel ID / APN</Label>
                <Input placeholder="Optional — e.g. 01-1234-5678" value={parcelId} onChange={(e) => setParcelId(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">County</Label>
                  <Input placeholder="Miami-Dade" value={county} onChange={(e) => setCounty(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">State</Label>
                  <Input placeholder="FL" value={state} onChange={(e) => setState(e.target.value)} />
                </div>
              </div>
            </div>
            <Button type="submit" disabled={mutation.isPending} className="w-full sm:w-auto">
              {mutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
              Run lookup
            </Button>
          </form>
        </Card>

        {mutation.isPending && (
          <Card className="p-10 text-center text-muted-foreground text-sm">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />
            Searching public property records…
          </Card>
        )}

        {!mutation.isPending && result && p && (
          <Card className="p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-display text-xl">{p.site_address || address || 'Property record'}</h2>
                <p className="text-sm text-muted-foreground">{[p.county || county, p.state || state].filter(Boolean).join(', ')}</p>
              </div>
              <ConfidenceBadge confidence={p.confidence} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Row icon={Home} label="Owner of record" value={p.owner_name} />
              <Row icon={Home} label="Co-owner" value={p.co_owner} />
              <Row icon={Building2} label="Owner type" value={p.owner_type} />
              <Row icon={FileText} label="Parcel ID / APN" value={p.parcel_id || parcelId} />
              <Row icon={MapPin} label="Mailing address" value={p.mailing_address} />
              <Row icon={DollarSign} label="Assessed value" value={p.assessed_value} />
              <Row icon={DollarSign} label="Last sale" value={[p.last_sale_date, p.last_sale_amount].filter(Boolean).join(' · ')} />
              <Row icon={Building2} label="Land use" value={p.land_use} />
              <Row icon={MapPin} label="Acreage" value={p.acreage} />
              <Row icon={Building2} label="Year built" value={p.year_built} />
            </div>

            {p.legal_description && (
              <div className="text-sm">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Legal description</div>
                <p className="text-muted-foreground">{p.legal_description}</p>
              </div>
            )}

            {p.is_current_owner === true && (
              <div className="flex items-center gap-2 text-sm text-success bg-success-soft border border-success-soft rounded-md px-3 py-2">
                <BadgeCheck className="w-4 h-4" /> Owner of record matches the expected claimant.
              </div>
            )}
            {p.is_current_owner === false && (
              <div className="flex items-center gap-2 text-sm text-critical bg-critical-soft border border-critical-soft rounded-md px-3 py-2">
                <ShieldAlert className="w-4 h-4" /> Ownership may have changed — verify before filing.
              </div>
            )}

            {p.notes && (
              <div className="text-sm">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Notes</div>
                <p className="text-muted-foreground whitespace-pre-wrap">{p.notes}</p>
              </div>
            )}

            {p.sources?.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Sources</div>
                <div className="flex flex-wrap gap-2">
                  {p.sources.map((s, i) => (
                    <a key={i} href={s} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      <ExternalLink className="w-3 h-3" /> {hostname(s)}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground pt-2 border-t border-border">{result.disclaimer}</p>
          </Card>
        )}

        {!mutation.isPending && !result && (
          <Card className="p-10 text-center">
            <Building2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="font-display text-xl">Verify ownership in seconds</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Enter a property address or assessor parcel number to pull the current owner of record, mailing address, assessed value, and sale history.
            </p>
          </Card>
        )}
      </div>
    </>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="text-foreground">{value || '—'}</div>
      </div>
    </div>
  );
}

function ConfidenceBadge({ confidence }) {
  const map = {
    high: 'text-success bg-success-soft border-success-soft',
    medium: 'text-warning bg-warning-soft border-warning-soft',
    low: 'text-critical bg-critical-soft border-critical-soft',
  };
  const label = confidence ? `${confidence[0].toUpperCase()}${confidence.slice(1)} confidence` : 'Confidence unknown';
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${map[confidence] || map.low}`}>
      {label}
    </span>
  );
}