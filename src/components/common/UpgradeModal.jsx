import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { trackEvent, EVENTS } from '@/lib/analytics';
import { getPlan, planPrice, TRIAL_LABEL } from '@/lib/planCatalog';

/**
 * Contextual upgrade prompt, shown when someone reaches for a feature their plan doesn't include.
 *
 * Props:
 *   open       boolean
 *   onClose    () => void
 *   trigger    'contact_clicked' | 'leads_viewed' | 'locked_field'  (for analytics)
 */
export default function UpgradeModal({ open, onClose, trigger = 'generic' }) {
  const pro = getPlan('pro');

  const handleUpgrade = () => {
    trackEvent(EVENTS.PRIMARY_CTA_CLICK, { cta: 'upgrade', location: 'upgrade_modal', trigger });
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose?.(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Get more with Pro</DialogTitle>
          <DialogDescription>{planPrice(pro)} a month after a {TRIAL_LABEL}. Cancel anytime.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {pro.features.map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" /> {item}
            </li>
          ))}
        </ul>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose}>Not now</Button>
          <Button asChild>
            <Link to="/upgrade" onClick={handleUpgrade}>Compare plans <ArrowRight className="w-4 h-4 ml-2" /></Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
