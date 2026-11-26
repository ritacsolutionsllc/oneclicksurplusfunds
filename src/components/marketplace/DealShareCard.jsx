import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Handshake, MapPin, Percent, Mail, Trash2, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '@/lib/plan';
import { formatDistanceToNow } from 'date-fns';

const NEED_LABELS = {
  notary: 'Notary',
  attorney: 'Attorney',
  skip_trace: 'Skip-trace',
  boots_on_ground: 'Boots on ground',
  court_filing: 'Court filing',
  spanish_speaker: 'Spanish speaker',
  title_research: 'Title research',
  other: 'Other',
};

export default function DealShareCard({ share, currentEmail, isAdmin, onExpressInterest, onMarkClosed, onDelete }) {
  const isOwner = share.created_by === currentEmail;
  const alreadyInterested = (share.interested_emails || []).includes(currentEmail);
  const isOpen = share.status === 'open';

  return (
    <Card className="p-5 hover-lift">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight">{share.title}</h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <MapPin className="w-3 h-3" />
            {share.county_name ? `${share.county_name}, ` : ''}{share.state}
            <span>·</span>
            <span>posted {formatDistanceToNow(new Date(share.created_date), { addSuffix: true })}</span>
          </div>
        </div>
        <Badge variant={isOpen ? 'default' : 'secondary'}>{share.status}</Badge>
      </div>

      {share.description && (
        <p className="text-sm text-foreground/90 mb-3 whitespace-pre-wrap">{share.description}</p>
      )}

      <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
        {share.estimated_surplus != null && (
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Est. surplus</div>
            <div className="font-medium text-success">{formatCurrency(share.estimated_surplus)}</div>
          </div>
        )}
        {share.split_pct_offered != null && (
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Percent className="w-3 h-3" /> Split offered
            </div>
            <div className="font-medium">{share.split_pct_offered}%</div>
          </div>
        )}
      </div>

      {share.needs?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {share.needs.map((n) => (
            <span key={n} className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
              {NEED_LABELS[n] || n}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 pt-3 border-t border-border">
        {isOwner || isAdmin ? (
          <>
            <div className="text-xs text-muted-foreground flex-1">
              {share.interested_emails?.length || 0} interested
            </div>
            {isOpen && (
              <Button size="sm" variant="outline" onClick={() => onMarkClosed(share)}>
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark closed
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => onDelete(share)}>
              <Trash2 className="w-3.5 h-3.5 text-destructive" />
            </Button>
          </>
        ) : isOpen ? (
          <>
            <Button
              size="sm"
              onClick={() => onExpressInterest(share)}
              disabled={alreadyInterested}
              className="flex-1"
            >
              <Handshake className="w-3.5 h-3.5 mr-1" />
              {alreadyInterested ? 'Interest sent' : "I'm interested"}
            </Button>
            {share.contact_email && (
              <a href={`mailto:${share.contact_email}?subject=${encodeURIComponent('Re: ' + share.title)}`}>
                <Button size="sm" variant="outline">
                  <Mail className="w-3.5 h-3.5" />
                </Button>
              </a>
            )}
          </>
        ) : (
          <div className="text-xs text-muted-foreground">This share is no longer open.</div>
        )}
      </div>
    </Card>
  );
}