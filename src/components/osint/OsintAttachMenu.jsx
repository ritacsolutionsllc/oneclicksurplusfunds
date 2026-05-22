import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Paperclip, Lock, Briefcase, Search, UserPlus } from 'lucide-react';

/**
 * Dropdown that picks an attach target: a lead, claim, or "new claimant".
 * Parent owns the actual attach mutation.
 */
export default function OsintAttachMenu({ disabled, onAttachLead, onAttachClaim, onAttachClaimant, defaultLeadId, defaultClaimId }) {
  const [open, setOpen] = useState(false);

  const { data: leads = [] } = useQuery({
    queryKey: ['osint_attach_leads'],
    queryFn: () => base44.entities.SurplusLead.list('-created_date', 50),
    enabled: open && !disabled,
  });

  const { data: claims = [] } = useQuery({
    queryKey: ['osint_attach_claims'],
    queryFn: () => base44.entities.Claim.list('-created_date', 50),
    enabled: open && !disabled,
  });

  if (disabled) {
    return (
      <Button size="sm" variant="outline" disabled className="gap-2">
        <Lock className="w-3.5 h-3.5" /> Upgrade to attach
      </Button>
    );
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="gap-2">
          <Paperclip className="w-3.5 h-3.5" /> Attach
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-h-96 overflow-y-auto">
        <DropdownMenuLabel className="text-[10px] tracking-widest uppercase">Attach to lead</DropdownMenuLabel>
        {leads.length === 0 ? (
          <DropdownMenuItem disabled className="text-xs italic">No leads yet</DropdownMenuItem>
        ) : (
          leads.slice(0, 8).map((l) => (
            <DropdownMenuItem key={l.id} onClick={() => onAttachLead(l)} className="text-xs">
              <Search className="w-3 h-3 mr-2 text-muted-foreground" />
              <span className="truncate">{l.owner_name || '—'} · {l.county_slug}</span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[10px] tracking-widest uppercase">Attach to claim</DropdownMenuLabel>
        {claims.length === 0 ? (
          <DropdownMenuItem disabled className="text-xs italic">No claims yet</DropdownMenuItem>
        ) : (
          claims.slice(0, 8).map((c) => (
            <DropdownMenuItem key={c.id} onClick={() => onAttachClaim(c)} className="text-xs">
              <Briefcase className="w-3 h-3 mr-2 text-muted-foreground" />
              <span className="truncate">{c.owner_name || '—'} · {c.county_name}</span>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onAttachClaimant} className="text-xs">
          <UserPlus className="w-3 h-3 mr-2 text-muted-foreground" />
          Save as new claimant
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}