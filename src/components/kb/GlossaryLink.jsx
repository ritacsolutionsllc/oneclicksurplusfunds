import React from 'react';
import { Link } from 'react-router-dom';

// Glossary terms that have a page people usually want next.
const RELATED = {
  'Surplus Funds List': { to: '/states', label: 'Find official lists by state' },
  'County Recorder': { to: '/county-guides', label: 'Browse county guides' },
  'Surplus Funds': { to: '/how-it-works', label: 'See how recovery works' },
  'Excess Proceeds': { to: '/county-guides', label: 'Browse county guides' },
  'Statute of Limitations': { to: '/states', label: 'Check deadlines by state' },
  'Skip Tracing': { to: '/features', label: 'See the research tools' },
  'Lien Priority': { to: '/tools/payoff', label: 'Estimate surplus after liens' },
};

export default function GlossaryLink({ term }) {
  const link = RELATED[term];
  if (!link) return null;
  return <>{' '}<Link to={link.to} className="text-primary font-medium underline underline-offset-2">{link.label}</Link></>;
}
