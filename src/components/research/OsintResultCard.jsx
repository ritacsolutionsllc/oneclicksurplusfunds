import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, MapPin, Phone, Mail, Users, ChevronDown, ChevronUp, Paperclip, Lock } from 'lucide-react';

const CONFIDENCE_COLORS = {
  high: 'bg-green-100 text-green-800',
  medium: 'bg-yellow-100 text-yellow-800',
  low: 'bg-muted text-muted-foreground',
};

export default function OsintResultCard({ result, canAttach, onAttach, linkedClaimId, linkedLeadId }) {
  const [expanded, setExpanded] = useState(false);
  const currentAddr = result.addresses.find((a) => a.type === 'current') || result.addresses[0];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
            <User className="w-5 h-5 text-secondary-foreground" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg leading-tight truncate">{result.name}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {result.age_range && <span>Age {result.age_range}</span>}
              {result.age_range && currentAddr && <span> · </span>}
              {currentAddr && <span>{[currentAddr.city, currentAddr.state].filter(Boolean).join(', ')}</span>}
            </div>
          </div>
        </div>
        <Badge className={CONFIDENCE_COLORS[result.confidence]}>{result.confidence}</Badge>
      </div>

      <div className="space-y-1.5 text-sm">
        {currentAddr && (
          <Row icon={MapPin}>
            <span>{currentAddr.line1}, {currentAddr.city}, {currentAddr.state} {currentAddr.postalCode}</span>
          </Row>
        )}
        {result.phones[0] && (
          <Row icon={Phone}>
            <span>{result.phones[0].value}</span>
            {result.phones[0].line_type && <span className="text-muted-foreground"> · {result.phones[0].line_type}</span>}
          </Row>
        )}
        {result.emails[0] && (
          <Row icon={Mail}><span>{result.emails[0].value}</span></Row>
        )}
      </div>

      {(result.addresses.length > 1 || result.phones.length > 1 || result.emails.length > 1 || result.relatives.length > 0) && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {expanded ? 'Show less' : 'Show all details'}
        </button>
      )}

      {expanded && (
        <div className="mt-3 pt-3 border-t space-y-3 text-sm">
          {result.addresses.length > 1 && (
            <DetailGroup title="All addresses" icon={MapPin}>
              {result.addresses.map((a, i) => (
                <li key={i} className="text-xs">
                  <span className="text-muted-foreground">[{a.type}]</span> {a.line1}, {a.city}, {a.state} {a.postalCode}
                </li>
              ))}
            </DetailGroup>
          )}
          {result.phones.length > 1 && (
            <DetailGroup title="Phones" icon={Phone}>
              {result.phones.map((p, i) => <li key={i} className="text-xs">{p.value} {p.line_type && `· ${p.line_type}`}</li>)}
            </DetailGroup>
          )}
          {result.emails.length > 1 && (
            <DetailGroup title="Emails" icon={Mail}>
              {result.emails.map((e, i) => <li key={i} className="text-xs">{e.value}</li>)}
            </DetailGroup>
          )}
          {result.relatives.length > 0 && (
            <DetailGroup title="Relatives" icon={Users}>
              {result.relatives.map((r, i) => <li key={i} className="text-xs">{r}</li>)}
            </DetailGroup>
          )}
        </div>
      )}

      <div className="mt-4 pt-3 border-t flex items-center gap-2">
        {canAttach ? (
          <Button size="sm" onClick={() => onAttach(result)} className="gap-2">
            <Paperclip className="w-3.5 h-3.5" />
            {linkedClaimId || linkedLeadId ? 'Attach as claimant' : 'Save as claimant'}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => onAttach(result)} className="gap-2">
            <Lock className="w-3.5 h-3.5" />
            Upgrade to attach
          </Button>
        )}
      </div>
    </Card>
  );
}

function Row({ icon: Icon, children }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className="w-3.5 h-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function DetailGroup({ title, icon: Icon, children }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground mb-1">
        <Icon className="w-3 h-3" />
        {title}
      </div>
      <ul className="space-y-0.5 pl-5 list-disc">{children}</ul>
    </div>
  );
}