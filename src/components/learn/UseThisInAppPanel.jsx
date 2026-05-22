import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TOOL_CTA } from '@/lib/learnPlaybookLinks';
import { Rocket, ArrowRight, MapPin } from 'lucide-react';

/**
 * "Use this in the app" — links from a lesson back into the relevant tool.
 * Built from lesson.related_tool + lesson.related_playbook_slug + lesson.related_county_slug.
 */
export default function UseThisInAppPanel({ lesson, county }) {
  const tool = lesson?.related_tool;
  const playbookSlug = lesson?.related_playbook_slug || lesson?.related_county_slug;
  if (!tool && !playbookSlug && !county) return null;

  const ctas = [];
  if (tool && TOOL_CTA[tool]) ctas.push({ key: tool, ...TOOL_CTA[tool] });
  if (playbookSlug) ctas.push({ key: 'playbook', label: 'Open county playbook', to: `/playbooks/${playbookSlug}`, icon: MapPin });

  if (ctas.length === 0) return null;

  return (
    <Card className="p-5 mt-10 border-primary/30 bg-primary/5">
      <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase text-primary">
        <Rocket className="w-3.5 h-3.5" /> Use this in the app
      </div>
      <p className="text-sm text-muted-foreground mt-1">
        Jump straight into the tool this lesson teaches.
      </p>
      <div className="flex flex-wrap gap-2 mt-4">
        {ctas.map((cta) => {
          const Icon = cta.icon;
          return (
            <Link key={cta.key} to={cta.to}>
              <Button variant="default" size="sm" className="gap-2">
                {Icon ? <Icon className="w-3.5 h-3.5" /> : null}
                {cta.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}