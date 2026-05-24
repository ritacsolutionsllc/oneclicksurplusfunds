import React, { useState, useMemo } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { isPro } from '@/lib/plan';
import PageHeader from '@/components/common/PageHeader';
import ProLocked from '@/components/pro/ProLocked';
import TemplateCard from '@/components/templates/TemplateCard';
import { Input } from '@/components/ui/input';
import { TEMPLATE_CATEGORIES, TEMPLATES, templatesByCategory } from '@/lib/templatesCatalog';
import { Search, FileText, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Templates() {
  const { data: user } = useCurrentUser();
  const userIsPro = isPro(user?.plan);
  const [activeCat, setActiveCat] = useState(TEMPLATE_CATEGORIES[0].key);
  const [search, setSearch] = useState('');

  const visible = useMemo(() => {
    const base = search ? TEMPLATES : templatesByCategory(activeCat);
    if (!search) return base;
    const q = search.toLowerCase();
    return TEMPLATES.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q)
    );
  }, [activeCat, search]);

  if (!userIsPro) return <ProLocked />;

  const activeMeta = TEMPLATE_CATEGORIES.find((c) => c.key === activeCat);

  return (
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Pro · Templates Library"
        title="Operator-ready templates."
        description="Outreach emails, SMS scripts, voicemails, claim documents, and county letters — copy, customize, send."
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search all templates…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Category tabs */}
        {!search && (
          <div className="flex gap-2 flex-wrap">
            {TEMPLATE_CATEGORIES.map((cat) => {
              const count = templatesByCategory(cat.key).length;
              const active = cat.key === activeCat;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveCat(cat.key)}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm border transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card border-border text-foreground/80 hover:border-primary/40'
                  )}
                >
                  {cat.label}
                  <span className={cn('ml-2 text-[10px] px-1.5 py-0.5 rounded-full', active ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Section heading */}
        {!search && activeMeta && (
          <div>
            <h2 className="font-display text-2xl leading-tight">{activeMeta.label}</h2>
            <p className="text-muted-foreground text-sm mt-1">{activeMeta.description}</p>
          </div>
        )}
        {search && (
          <div className="text-sm text-muted-foreground">
            {visible.length} match{visible.length === 1 ? '' : 'es'} for "{search}"
          </div>
        )}

        {/* Templates list */}
        {visible.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
            No templates found. Try a different search.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {visible.map((t) => (
              <TemplateCard key={t.id} template={t} />
            ))}
          </div>
        )}

        {/* Legal disclaimer */}
        <div className="mt-10 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Use responsibly.</strong> These templates are starting points, not legal advice. Have an attorney licensed in your state review any contract, assignment, or POA before using it on a real claim. Always comply with state-specific surplus funds laws and TCPA/CAN-SPAM rules for outreach.
          </div>
        </div>
      </div>
    </div>
  );
}