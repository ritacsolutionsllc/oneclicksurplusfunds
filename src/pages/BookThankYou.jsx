import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PublicNav from '@/components/public/PublicNav';
import { Button } from '@/components/ui/button';
import { Loader2, Download } from 'lucide-react';
import { downloadClaimTracker, downloadResearchChecklist } from '@/lib/bookBonuses';
import { trackBook } from '@/lib/bookAnalytics';

export default function BookThankYou() {
  const sessionId = new URLSearchParams(window.location.search).get('session_id');
  const { data, isLoading, error } = useQuery({
    queryKey: ['book_download', sessionId],
    queryFn: async () => (await base44.functions.invoke('deliverBook', { session_id: sessionId })).data,
    enabled: !!sessionId,
    retry: 2,
    retryDelay: 2000,
  });

  useEffect(() => { if (data?.download_url) trackBook('book_purchase_complete'); }, [data]);

  return (
    <div className="book-theme bg-background text-foreground min-h-screen">
      <PublicNav />
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <h1 className="font-display text-4xl text-foreground">Thank you for your order</h1>
        {isLoading && <p className="mt-6 text-muted-foreground flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Confirming your payment…</p>}
        {(!sessionId || error) && <p className="mt-6 text-destructive">We could not confirm this order yet. Please refresh in a moment or contact support.</p>}
        {data?.download_url && (
          <div className="mt-8 space-y-4">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-semibold">
              <a href={data.download_url} target="_blank" rel="noreferrer"><Download className="w-4 h-4" /> Download Your Book (PDF)</a>
            </Button>
            <p className="text-xs text-muted-foreground">This link expires in 15 minutes. Refresh this page for a new one.</p>
            <div className="rounded-xl border bg-card p-5 text-left">
              <h2 className="font-semibold text-foreground">Your bonuses</h2>
              <div className="mt-3 flex flex-col sm:flex-row gap-2">
                <Button variant="outline" onClick={downloadResearchChecklist}>Research Checklist</Button>
                <Button variant="outline" onClick={downloadClaimTracker}>Claim Tracking Spreadsheet</Button>
                <Button variant="outline" asChild><Link to="/states">Resource Directory</Link></Button>
              </div>
            </div>
            <Button asChild size="lg" className="bg-primary text-primary-foreground"><Link to="/signup">Join the Platform Free</Link></Button>
          </div>
        )}
      </div>
    </div>
  );
}