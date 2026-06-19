import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MobileSelect from '@/components/common/MobileSelect';
import PageHeader from '@/components/common/PageHeader';
import { Plus, Search, Library as LibraryIcon, FileX } from 'lucide-react';
import { LIBRARY_CATEGORIES, US_STATES } from '@/lib/libraryCategories';
import UploadDocumentDialog from '@/components/library/UploadDocumentDialog';
import LibraryDocumentCard from '@/components/library/LibraryDocumentCard';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPaid } from '@/lib/plan';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';

const CATEGORY_OPTIONS = [{ value: 'all', label: 'All categories' }, ...LIBRARY_CATEGORIES];
const STATE_OPTIONS = [
  { value: 'all', label: 'All states' },
  { value: '__generic__', label: 'Generic (no state)' },
  ...US_STATES.map((s) => ({ value: s, label: s })),
];

export default function Library() {
  const qc = useQueryClient();
  const { data: user } = useCurrentUser();
  const userIsPaid = isPaid(user?.plan);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [state, setState] = useState('all');

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['library_documents'],
    queryFn: () => base44.entities.LibraryDocument.list('-created_date', 500),
  });

  const deleteMutation = useMutation({
    mutationFn: (doc) => base44.entities.LibraryDocument.delete(doc.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['library_documents'] });
      toast.success('Document deleted');
    },
    onError: () => toast.error('Could not delete'),
  });

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return docs.filter((d) => {
      if (category !== 'all' && d.category !== category) return false;
      if (state === '__generic__' && d.state) return false;
      if (state !== 'all' && state !== '__generic__' && d.state !== state) return false;
      if (qLower) {
        const hay = [d.title, d.description, d.county_name, d.state, ...(d.tags || [])].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [docs, q, category, state]);

  const groups = useMemo(() => {
    const map = {};
    for (const d of filtered) {
      const key = d.category || 'other';
      (map[key] ||= []).push(d);
    }
    return map;
  }, [filtered]);

  const handleDelete = (doc) => {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    deleteMutation.mutate(doc);
  };

  if (!userIsPaid) {
    return (
      <div className="animate-fade-in">
        <PageHeader
          eyebrow="Personal Document Database"
          title="Your forms & county documents"
          description="Upload, tag, and access standard legal forms and county-specific instructions in one place."
        />
        <div className="max-w-xl mx-auto px-6 lg:px-10 py-16 text-center">
          <Card className="p-10">
            <Lock className="w-10 h-10 mx-auto text-muted-foreground" />
            <h2 className="font-display text-2xl mt-4">Subscription required</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              The Document Library is available on Starter and Pro plans. Subscribe to upload, organize, and access your legal forms and county-specific documents.
            </p>
            <Link to="/upgrade">
              <Button className="mt-6">View plans & subscribe</Button>
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Personal Document Database"
        title="Your forms & county documents"
        description="Upload, tag, and access standard legal forms and county-specific instructions in one place."
        actions={
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" /> Upload document
          </Button>
        }
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8">
        {/* Filters */}
        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, county, tag…"
                className="pl-9"
              />
            </div>
            <MobileSelect value={category} onValueChange={setCategory} label="Category" options={CATEGORY_OPTIONS} />
            <MobileSelect value={state} onValueChange={setState} label="State" options={STATE_OPTIONS} />
          </div>
          <div className="text-xs text-muted-foreground mt-3">
            {filtered.length} of {docs.length} document{docs.length === 1 ? '' : 's'}
          </div>
        </Card>

        {/* Content */}
        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Loading library…</div>
        ) : docs.length === 0 ? (
          <Card className="p-16 text-center">
            <LibraryIcon className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-2xl mt-4">Your library is empty</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Upload your standard fee agreements, county claim forms, and instructional PDFs to keep them within reach during every claim.
            </p>
            <Button className="mt-6" onClick={() => setUploadOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Upload your first document
            </Button>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-16 text-center">
            <FileX className="w-10 h-10 mx-auto text-muted-foreground" />
            <h3 className="font-display text-xl mt-4">No documents match those filters</h3>
            <p className="text-sm text-muted-foreground mt-2">Try widening the search or clearing filters.</p>
          </Card>
        ) : (
          Object.entries(groups).map(([cat, items]) => (
            <section key={cat} className="mb-8">
              <h2 className="font-display text-xl mb-3">
                {LIBRARY_CATEGORIES.find((c) => c.value === cat)?.label || 'Other'}
                <span className="text-sm text-muted-foreground font-sans ml-2">({items.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((doc) => (
                  <LibraryDocumentCard
                    key={doc.id}
                    doc={doc}
                    canDelete={doc.created_by === user?.email || user?.role === 'admin'}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>

      <UploadDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onCreated={() => qc.invalidateQueries({ queryKey: ['library_documents'] })}
      />
    </div>
  );
}