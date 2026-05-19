import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/50">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-muted mx-auto flex items-center justify-center mb-4">
          <Icon className="w-5 h-5 text-muted-foreground" />
        </div>
      )}
      <h3 className="font-display text-xl">{title}</h3>
      {description && <p className="text-muted-foreground mt-2 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}