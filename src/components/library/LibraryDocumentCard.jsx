import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, ExternalLink, Trash2, MapPin, Tag, Copy } from 'lucide-react';
import { LIBRARY_CATEGORY_LABEL } from '@/lib/libraryCategories';
import { format } from 'date-fns';
import { toast } from 'sonner';

function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function LibraryDocumentCard({ doc, onDelete, canDelete }) {
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(doc.file_url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy');
    }
  };

  return (
    <Card className="p-5 hover-lift">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-muted text-foreground/70">
              {LIBRARY_CATEGORY_LABEL[doc.category] || doc.category}
            </div>
            {doc.is_template && (
              <div className="text-[10px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-accent/15 text-accent-foreground">
                Template
              </div>
            )}
            {doc.version && (
              <div className="text-[10px] text-muted-foreground">v{doc.version}</div>
            )}
          </div>
          <div className="font-medium text-foreground mt-1.5 truncate">{doc.title}</div>
          {doc.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{doc.description}</p>
          )}
          <div className="flex items-center gap-3 flex-wrap mt-2 text-xs text-muted-foreground">
            {(doc.state || doc.county_name) && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {[doc.county_name, doc.state].filter(Boolean).join(', ')}
              </span>
            )}
            {doc.file_size ? <span>{fmtSize(doc.file_size)}</span> : null}
            {doc.created_date && <span>Added {format(new Date(doc.created_date), 'MMM d, yyyy')}</span>}
          </div>
          {doc.tags?.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap mt-2">
              {doc.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                  <Tag className="w-2.5 h-2.5" /> {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 mt-4">
        <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="flex-1">
          <Button size="sm" className="w-full">
            <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Open
          </Button>
        </a>
        <Button size="sm" variant="outline" onClick={copyLink}>
          <Copy className="w-3.5 h-3.5" />
        </Button>
        {canDelete && (
          <Button size="sm" variant="outline" onClick={() => onDelete(doc)} className="text-destructive hover:text-destructive">
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </Card>
  );
}