import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CalendarDays, CheckCircle, RefreshCw, Unplug, AlertCircle } from 'lucide-react';

const CONNECTOR_ID = '6a34b43d951ff825a1c9da29';

export default function CalendarSyncPanel({ claimId = null }) {
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Rule 2: reusable check — try syncing to detect connection
  const checkConnection = async () => {
    try {
      // A lightweight probe: attempt the sync with single claim if claimId provided
      const res = await base44.functions.invoke('syncClaimDeadlines', {
        action: 'probe',
        claim_id: claimId,
      });
      setConnected(true);
      return true;
    } catch {
      setConnected(false);
      return false;
    }
  };

  // Rule 1+2: auth check on mount
  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) await checkConnection();
      setLoading(false);
    });
  }, []);

  // Rule 3: open OAuth popup, poll for close
  const handleConnect = async () => {
    setError(null);
    const url = await base44.connectors.connectAppUser(CONNECTOR_ID);
    const popup = window.open(url, '_blank', 'width=600,height=700');
    const timer = setInterval(async () => {
      if (!popup || popup.closed) {
        clearInterval(timer);
        setLoading(true);
        await checkConnection();
        setLoading(false);
      }
    }, 500);
  };

  const handleDisconnect = async () => {
    await base44.connectors.disconnectAppUser(CONNECTOR_ID);
    setConnected(false);
    setResult(null);
  };

  const handleSync = async () => {
    setSyncing(true);
    setError(null);
    setResult(null);
    try {
      const res = await base44.functions.invoke('syncClaimDeadlines', {
        action: claimId ? 'single' : 'all',
        claim_id: claimId || null,
      });
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-4 flex items-center gap-3 text-muted-foreground text-sm">
        <RefreshCw className="w-4 h-4 animate-spin" />
        Checking Google Calendar connection…
      </Card>
    );
  }

  if (!connected) {
    return (
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <CalendarDays className="w-5 h-5 text-primary mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">Sync deadlines to Google Calendar</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Connect your Google Calendar to automatically add filing deadlines with links back to each claim.
            </p>
            <Button size="sm" className="mt-3" onClick={handleConnect}>
              Connect Google Calendar
            </Button>
            {error && <p className="text-xs text-destructive mt-2">{error}</p>}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <CheckCircle className="w-5 h-5 text-success mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">Google Calendar connected</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {claimId
              ? 'Sync this claim\'s deadline to your Google Calendar.'
              : 'Sync all active claim deadlines to your Google Calendar.'}
          </p>
          {result && (
            <div className="mt-2 text-xs text-success font-medium">
              ✓ {result.synced} event{result.synced !== 1 ? 's' : ''} synced to Google Calendar
            </div>
          )}
          {error && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-destructive">
              <AlertCircle className="w-3.5 h-3.5" /> {error}
            </div>
          )}
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" onClick={handleSync} disabled={syncing}>
              {syncing ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <CalendarDays className="w-3.5 h-3.5 mr-1.5" />}
              {syncing ? 'Syncing…' : claimId ? 'Sync this deadline' : 'Sync all deadlines'}
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDisconnect}>
              <Unplug className="w-3.5 h-3.5 mr-1" /> Disconnect
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}