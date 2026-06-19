import React from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';

export default function ProBenefitCard({ icon: Icon, title, description, to, cta = 'Open', badge }) {
  const inner = (
    <Card className="p-6 h-full flex flex-col hover:border-primary/40 hover:shadow-md transition-all cursor-pointer">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center">
          <Icon className="w-5 h-5 text-accent-foreground" />
        </div>
        {badge && (
          <span className={`text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full font-semibold ${
            badge === 'New' ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground'
          }`}>
            {badge}
          </span>
        )}
      </div>
      <h3 className="font-display text-xl leading-tight">{title}</h3>
      <p className="text-sm text-muted-foreground mt-2 flex-1">{description}</p>
      <div className="text-xs text-primary flex items-center gap-1 mt-5 pt-4 border-t border-border">
        {cta} <ArrowRight className="w-3 h-3" />
      </div>
    </Card>
  );

  if (!to) return inner;
  if (to.startsWith('http')) {
    return <a href={to} target="_blank" rel="noopener noreferrer">{inner}</a>;
  }
  return <Link to={to}>{inner}</Link>;
}