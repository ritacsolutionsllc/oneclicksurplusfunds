import React from 'react';

// Same move as dragging a card, for keyboard, screen reader, and touch users.
export default function MoveClaimSelect({ claim, columns, columnId, onMove }) {
  return (
    <select
      aria-label={`Move ${claim.owner_name || 'claim'} to`}
      value={columnId}
      onChange={(e) => onMove(e.target.value)}
      className="mt-2 w-full h-8 rounded-md border border-border bg-card px-2 text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {columns.map((c) => (
        <option key={c.id} value={c.id}>{c.id === columnId ? `In ${c.title}` : `Move to ${c.title}`}</option>
      ))}
    </select>
  );
}
