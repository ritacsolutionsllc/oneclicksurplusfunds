import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { trackEvent, EVENTS } from '@/lib/analytics';

/**
 * Contextual upgrade modal — shown after a trigger event (contact clicked,
 * 3 leads viewed, locked field accessed).
 *
 * Props:
 *   open       boolean
 *   onClose    () => void
 *   trigger    'contact_clicked' | 'leads_viewed' | 'locked_field'  (for analytics)
 */
export default function UpgradeModal({ open, onClose, trigger = 'generic' }) {
  if (!open) return null;

  const handleUpgrade = () => {
    trackEvent(EVENTS.ROI_CALCULATOR_CALCULATED, { source: 'upgrade_modal', trigger });
    // Navigation handled by Link below
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-8 animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="text-4xl mb-3">🔓</div>
          <h2 className="font-display text-2xl text-foreground mb-2">
            Unlock Full Access
          </h2>
          <p className="text-muted-foreground text-sm">
            You've found a real opportunity. Don't stop here.
          </p>
        </div>

        <div className="rounded-xl bg-success-soft border border-success-soft p-4 mb-5 text-center">
          <p className="text-xs text-muted-foreground mb-1">One deal can earn you</p>
          <p className="font-display text-2xl text-success">$5,000 – $25,000+</p>
        </div>

        <ul className="space-y-2 mb-6">
          {[
            'Full owner details & contact info',
            'All available counties and states',
            'AI claim guidance',
            'Outreach tools & templates',
          ].map(item => (
            <li key={item} className="flex items-center gap-2.5 text-sm text-foreground">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" /> {item}
            </li>
          ))}
        </ul>

        <div className="space-y-2">
          <Link to="/upgrade" onClick={handleUpgrade}>
            <Button size="lg" className="w-full h-11 text-base">
              Upgrade to Pro <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
          <button
            onClick={onClose}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}