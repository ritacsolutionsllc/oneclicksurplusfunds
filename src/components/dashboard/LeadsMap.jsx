import React, { useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, ArrowRight } from 'lucide-react';
import { ACTIVE_CLAIM_STATUSES, formatCurrency } from '@/lib/plan';
import { getStateCoord } from '@/lib/stateCoords';

// US bounds so the map always frames the country
const US_CENTER = [39.5, -98.35];
const US_ZOOM = 3.6;

function aggregateByState(claims) {
  const byState = new Map();
  for (const c of claims) {
    if (!c.state) continue;
    const key = String(c.state).toUpperCase();
    const bucket = byState.get(key) || { state: key, count: 0, amount: 0, claims: [] };
    bucket.count += 1;
    bucket.amount += Number(c.amount) || 0;
    bucket.claims.push(c);
    byState.set(key, bucket);
  }
  return Array.from(byState.values());
}

function radiusForCount(count, maxCount) {
  // Scale 8–28px radius based on relative count
  const min = 8;
  const max = 28;
  if (maxCount <= 1) return min;
  const ratio = Math.sqrt(count / maxCount);
  return Math.round(min + (max - min) * ratio);
}

export default function LeadsMap({ claims = [] }) {
  const [focusState, setFocusState] = useState(null);

  const activeClaims = useMemo(
    () => claims.filter((c) => ACTIVE_CLAIM_STATUSES.includes(c.status)),
    [claims]
  );

  const points = useMemo(() => {
    return aggregateByState(activeClaims)
      .map((b) => ({ ...b, coord: getStateCoord(b.state) }))
      .filter((b) => !!b.coord);
  }, [activeClaims]);

  const maxCount = points.reduce((m, p) => Math.max(m, p.count), 0);
  const totalAmount = points.reduce((s, p) => s + p.amount, 0);

  if (activeClaims.length === 0) {
    return (
      <Card className="p-8 text-center">
        <h2 className="font-display text-xl flex items-center justify-center gap-2 mb-1">
          <MapPin className="w-5 h-5 text-primary" />
          Recovery map
        </h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Once you have active claims, you'll see them plotted here by state so you can focus your recovery efforts.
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
            <MapPin className="w-5 h-5 text-primary" />
            Recovery map
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {activeClaims.length} active claim{activeClaims.length === 1 ? '' : 's'} across {points.length} state{points.length === 1 ? '' : 's'} · {formatCurrency(totalAmount)} in pipeline
          </p>
        </div>
        {focusState && (
          <Button size="sm" variant="outline" onClick={() => setFocusState(null)}>
            Clear focus
          </Button>
        )}
      </div>

      <div className="h-80 w-full bg-muted/20 relative z-0">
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
          {points.map((p) => {
            const radius = radiusForCount(p.count, maxCount);
            const isFocused = focusState === p.state;
            return (
              <CircleMarker
                key={p.state}
                center={[p.coord.lat, p.coord.lng]}
                radius={radius}
                pathOptions={{
                  color: 'hsl(222, 85%, 55%)',
                  fillColor: 'hsl(222, 85%, 55%)',
                  fillOpacity: isFocused ? 0.7 : 0.45,
                  weight: isFocused ? 3 : 1.5,
                }}
                eventHandlers={{
                  click: () => setFocusState(p.state),
                }}
              >
                <Tooltip direction="top" offset={[0, -4]}>
                  <strong>{p.coord.name}</strong> — {p.count} claim{p.count === 1 ? '' : 's'}
                </Tooltip>
                <Popup>
                  <div className="text-sm">
                    <div className="font-semibold">{p.coord.name}</div>
                    <div className="text-muted-foreground text-xs mt-0.5">
                      {p.count} active · {formatCurrency(p.amount)}
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {focusState && (
        <FocusedStatePanel
          state={focusState}
          bucket={points.find((p) => p.state === focusState)}
        />
      )}
    </Card>
  );
}

function FocusedStatePanel({ state, bucket }) {
  if (!bucket) return null;
  const coord = getStateCoord(state);
  return (
    <div className="p-4 border-t border-border bg-muted/30">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="font-display text-lg">{coord?.name || state}</div>
          <div className="text-xs text-muted-foreground">
            {bucket.count} active claim{bucket.count === 1 ? '' : 's'} · {formatCurrency(bucket.amount)}
          </div>
        </div>
        <Link to={`/workspace?state=${state}`} className="text-sm text-primary hover:underline inline-flex items-center gap-1">
          Open in workspace <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      <ul className="divide-y divide-border max-h-40 overflow-y-auto">
        {bucket.claims.slice(0, 8).map((c) => (
          <li key={c.id}>
            <Link to={`/workspace/${c.id}`} className="flex items-center justify-between py-2 hover:text-primary transition-colors">
              <span className="text-sm truncate">{c.owner_name || 'Untitled'} · {c.county_name}</span>
              <span className="text-sm font-medium text-success">{formatCurrency(c.amount)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}