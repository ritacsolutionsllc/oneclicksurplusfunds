import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

export default function TemplateCard({ template }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(template.content);
      setCopied(true);
      toast.success('Template copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — select and copy manually.');
      setOpen(true);
    }
  };

  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-muted/30 transition-colors"
      >
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg leading-tight">{template.title}</div>
          {template.description && (
            <div className="text-sm text-muted-foreground mt-1">{template.description}</div>
          )}
          {template.placeholders?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {template.placeholders.slice(0, 6).map((p) => (
                <span key={p} className="text-[10px] tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                  {`{${p}}`}
                </span>
              ))}
              {template.placeholders.length > 6 && (
                <span className="text-[10px] text-muted-foreground">+{template.placeholders.length - 6} more</span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            className="gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </button>
      {open && (
        <div className="px-5 pb-5 pt-0 border-t border-border bg-muted/20">
          <pre className="text-sm font-mono whitespace-pre-wrap leading-relaxed text-foreground/90 mt-4 max-h-[480px] overflow-auto p-4 bg-card rounded-md border border-border">
            {template.content}
          </pre>
          <div className="text-[11px] text-muted-foreground mt-3">
            Replace each <code className="bg-muted px-1 rounded">{`{placeholder}`}</code> with your specifics before sending.
          </div>
        </div>
      )}
    </Card>
  );
}