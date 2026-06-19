import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { History, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';

export default function RuleVersionHistory({ ruleSetId }) {
  const [expanded, setExpanded] = useState(null);

  const { data: logs = [] } = useQuery({
    queryKey: ['rule_version_logs', ruleSetId],
    queryFn: () => base44.entities.RuleVersionLog.filter({ rule_set_id: ruleSetId }, '-changed_at'),
    enabled: !!ruleSetId,
  });

  if (!logs.length) return (
    <div className="text-center py-8 text-muted-foreground text-sm">No version history yet.</div>
  );

  return (
    <div className="space-y-2">
      {logs.map((log, i) => (
        <Card key={log.id} className="p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <History className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {log.version_label && <Badge variant="outline" className="text-[10px] font-mono">{log.version_label}</Badge>}
                  <span className="text-xs font-medium">{log.change_summary}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {log.changed_by}
                  {log.changed_at && <> · {format(new Date(log.changed_at), 'MMM d, yyyy h:mm a')}</>}
                </div>
              </div>
            </div>
            {(log.previous_version_json || log.new_version_json) && (
              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setExpanded(expanded === i ? null : i)}>
                {expanded === i ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </Button>
            )}
          </div>
          {expanded === i && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px] font-mono">
              {log.previous_version_json && (
                <div>
                  <div className="font-sans text-xs font-medium text-muted-foreground mb-1">Previous</div>
                  <pre className="bg-muted/50 rounded p-2 overflow-auto max-h-40 whitespace-pre-wrap">{JSON.stringify(JSON.parse(log.previous_version_json), null, 2)}</pre>
                </div>
              )}
              {log.new_version_json && (
                <div>
                  <div className="font-sans text-xs font-medium text-muted-foreground mb-1">New</div>
                  <pre className="bg-green-50 rounded p-2 overflow-auto max-h-40 whitespace-pre-wrap">{JSON.stringify(JSON.parse(log.new_version_json), null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}