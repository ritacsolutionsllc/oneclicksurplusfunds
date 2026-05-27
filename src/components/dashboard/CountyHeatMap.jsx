import React, { useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Flame, TrendingUp, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';
import { getStateCoord } from '@/lib/stateCoords';

const US_CENTER = [39.5, -98.35];
const US_ZOOM = 3.6;

// Aggregate surplus leads + claims into county-level buckets keyed by "county_name|state".
// Returns array sorted by total surplus value (descending).
function aggregateByCounty(leads = [], claims = []) {
  const byCounty = new Map();

  const push = (item, isLead) => {
    const county = (item.county_name || '').trim();
    const state = (item.state || '').trim().toUpperCase();
    if (!county || !state) return;
    const key = `${county}|${state}`;
    const value = Number(isLead ? item.surplus_amount : item.amount) || 0;
    const bucket = byCounty.get(key) || {
      key, county, state, lead_count: 0, claim_count: 0, total_value: 0,
    };
    if (isLead) bucket.lead_count += 1;
    else bucket.claim_count += 1;
    bucket.total_value += value;
    byCounty.set(key, bucket);
  };

  for (const l of leads) push(l, true);
  for (const c of claims) push(c, false);

  return Array.from(byCounty.values()).sort((a, b) => b.total_value - a.total_value);
}

// Offset multiple counties in the same state by jittering around the state center,
// so markers don't all stack on top of each other.
function placeOnMap(buckets) {
  const perStateIdx = new Map();
  return buckets.map((b) => {
    const coord = getStateCoord(b.state);
    if (!coord) return { ...b, lat: null, lng: null };
    const idx = perStateIdx.get(b.state) || 0;
    perStateIdx.set(b.state, idx + 1);
    // Simple spiral jitter — small offsets keep markers near the state center.
    const angle = idx * 1.7;
    const r = idx === 0 ? 0 : 0.6 + idx * 0.25;
    return {
      ...b,
      lat: coord.lat + Math.sin(angle) * r,
      lng: coord.lng + Math.cos(angle) * r,
    };
  });
}

function radiusForValue(value, maxValue) {
  const min = 9;
  const max = 32;
  if (maxValue <= 0) return min;
  const ratio = Math.sqrt(value / maxValue);
  return Math.round(min + (max - min) * ratio);
}

// Heat color from cool blue → hot red based on rank percentile.
function colorForRank(rank, total) {
  if (total <= 1) return 'hsl(12, 85%, 58%)';
  const pct = rank / Math.max(1, total - 1); // 0 = hottest
  if (pct < 0.15) return 'hsl(12, 85%, 58%)';   // critical red — top tier
  if (pct < 0.4)  return 'hsl(38, 95%, 55%)';   // warm amber
  if (pct < 0.7)  return 'hsl(222, 85%, 55%)';  // primary blue
  return 'hsl(178, 70%, 42%)';                  // teal — lower tier
}

export default function CountyHeatMap({ claims = [], leads = [], topN = 25 }) {
  const [focused, setFocused] = useState(null);

  const buckets = useMemo(() => aggregateByCounty(leads, claims), [leads, claims]);
  const top = useMemo(() => placeOnMap(buckets.slice(0, topN)).filter((b) => b.lat != null), [buckets, topN]);
  const maxValue = top[0]?.total_value || 0;
  const grandTotal = top.reduce((s, b) => s + b.total_value, 0);

  if (top.length === 0) {
    return (
      <Card className="p-8 text-center">
        <h2 className="font-display text-xl flex items-center justify-center gap-2 mb-1">
          <Flame className="w-5 h-5 text-[hsl(var(--status-critical))]" />
          Top counties by surplus
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Add leads or claims with county + state to see which regions hold the most recoverable money.
        </p>
        <Link to="/leads"><Button className="mt-5" size="sm">Find leads</Button></Link>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="p-5 border-b border-border flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-xl flex items-center gap-2">
            <Flame className="w-5 h-5 text-[hsl(var(--status-critical))]" />
            Top counties by surplus value
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Top {top.length} counties · {formatCurrency(grandTotal)} in combined value
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-foreground">
          <LegendDot color="hsl(12, 85%, 58%)" label="Hottest" />
          <LegendDot color="hsl(38, 95%, 55%)" label="Strong" />
          <LegendDot color="hsl(222, 85%, 55%)" label="Solid" />
          <LegendDot color="hsl(178, 70%, 42%)" label="Watch" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        <div className="h-80 lg:h-96 w-full bg-muted/20 relative z-0 lg:col-span-2">
          <MapContainer
            center={US_CENTER}
            zoom={US_ZOOM}
            scrollWheelZoom={false}
            style={{ height: '100%', width: '100%' }}
            attributionControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OpenStreetMap &copy; CARTO'
            />
            {top.map((b, idx) => {
              const radius = radiusForValue(b.total_value, maxValue);
              const color = colorForRank(idx, top.length);
              const isFocused = focused?.key === b.key;
              return (
                <CircleMarker
                  key={b.key}
                  center={[b.lat, b.lng]}
                  radius={radius}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: isFocused ? 0.75 : 0.5,
                    weight: isFocused ? 3 : 1.5,
                  }}
                  eventHandlers={{ click: () => setFocused(b) }}
                >
                  <Tooltip direction="top" offset={[0, -4]}>
                    <strong>#{idx + 1} {b.county}, {b.state}</strong>
                    <br />
                    {formatCurrency(b.total_value)}
                  </Tooltip>
                  <Popup>
                    <div className="text-sm">
                      <div className="font-semibold">{b.county}, {b.state}</div>
                      <div className="text-muted-foreground text-xs mt-0.5">
                        {formatCurrency(b.total_value)} · {b.lead_count} leads · {b.claim_count} claims
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        <div className="border-t lg:border-t-0 lg:border-l border-border max-h-96 overflow-y-auto">
          <div className="p-4 pb-2 text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="w-3 h-3" /> Ranked leaderboard
          </div>
          <ul className="divide-y divide-border">
            {top.map((b, idx) => {
              const color = colorForRank(idx, top.length);
              const isFocused = focused?.key === b.key;
              return (
                <li key={b.key}>
                  <button
                    onClick={() => setFocused(b)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40 transition-colors ${isFocused ? 'bg-muted/40' : ''}`}
                  >
                    <span className="text-xs font-mono text-muted-foreground w-5 text-right">#{idx + 1}</span>
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{b.county}, {b.state}</div>
                      <div className="text-xs text-muted-foreground">
                        {b.lead_count} lead{b.lead_count === 1 ? '' : 's'} · {b.claim_count} claim{b.claim_count === 1 ? '' : 's'}
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-success">{formatCurrency(b.total_value)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {focused && (
        <div className="p-4 border-t border-border bg-muted/30 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="font-display text-lg">{focused.county}, {focused.state}</div>
            <div className="text-xs text-muted-foreground">
              {formatCurrency(focused.total_value)} total · {focused.lead_count} leads · {focused.claim_count} claims
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/leads?state=${focused.state}`}>
              <Button size="sm" variant="outline">
                View leads <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
            <Link to={`/playbooks?state=${focused.state}`}>
              <Button size="sm" variant="outline">
                Playbook <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </Card>
  );
}

function LegendDot({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-2 h-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}