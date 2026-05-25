import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, ExternalLink, Info, ShieldCheck } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import MobileSelect from '@/components/common/MobileSelect';
import { STATE_SITES } from '@/lib/stateUnclaimedSites';

export default function Search() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    business_name: '',
    city: '',
    state: '',
    property_id: '',
  });

  const update = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleSearch = (e) => {
    e?.preventDefault?.();
    const params = new URLSearchParams();
    Object.entries(form).forEach(([k, v]) => { if (v) params.set(k, v); });
    navigate(`/search/results?${params.toString()}`);
  };

  const canSearch = !!(form.first_name || form.last_name || form.business_name);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Unclaimed Property Search"
        title="Search for unclaimed property — free."
        description="Search the official state and multi-state databases. When you find a match, save it to your claim workspace and we'll guide you through filing."
      />

      <div className="max-w-4xl mx-auto px-6 lg:px-10 py-10 space-y-6">
        {/* Free callout */}
        <Card className="p-4 bg-info-soft border-info-soft flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-info mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <div className="font-medium">Free to search through official sources.</div>
            <div className="text-muted-foreground mt-0.5">
              We deep-link directly to MissingMoney and the official state unclaimed-property portals.
              Save any result into your claim workspace to complete the claim end-to-end.
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>First name</Label>
                <Input value={form.first_name} onChange={(e) => update({ first_name: e.target.value })} placeholder="Jane" />
              </div>
              <div className="space-y-1.5">
                <Label>Last name</Label>
                <Input value={form.last_name} onChange={(e) => update({ last_name: e.target.value })} placeholder="Doe" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Business name (optional)</Label>
              <Input value={form.business_name} onChange={(e) => update({ business_name: e.target.value })} placeholder="Acme LLC" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => update({ city: e.target.value })} placeholder="Bishop" />
              </div>
              <div className="space-y-1.5">
                <Label>State</Label>
                <MobileSelect
                  value={form.state}
                  onValueChange={(v) => update({ state: v })}
                  label="State"
                  placeholder="All states"
                  options={[
                    { value: '', label: 'All states' },
                    ...STATE_SITES.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` })),
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Property ID</Label>
                <Input value={form.property_id} onChange={(e) => update({ property_id: e.target.value })} placeholder="Optional" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button type="submit" size="lg" disabled={!canSearch} className="flex-1">
                <SearchIcon className="w-4 h-4 mr-2" /> Search Unclaimed Property
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => navigate('/states')}
              >
                <ExternalLink className="w-4 h-4 mr-2" /> Browse State Sites
              </Button>
            </div>

            {!canSearch && (
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="w-3.5 h-3.5 mt-0.5" />
                Enter at least a first name, last name, or business name to search.
              </div>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}