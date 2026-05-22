import React, { useState } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Drop-in replacement for Select that uses a Drawer on mobile.
 * Props: value, onValueChange, placeholder, label, options=[{value, label}], children (for desktop fallback)
 */
export default function MobileSelect({ value, onValueChange, placeholder, label, options = [], triggerClassName, children }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  if (!isMobile) {
    // On desktop, render normal Select
    if (children) return children;
    return (
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className={triggerClassName}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  // Mobile: Drawer-based selection
  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder || 'Select…';

  return (
    <>
      <Button
        variant="outline"
        className={cn('w-full justify-between text-left font-normal', triggerClassName)}
        onClick={() => setOpen(true)}
      >
        <span className="truncate">{selectedLabel}</span>
        <svg className="w-4 h-4 ml-2 opacity-50 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
      </Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{label || 'Select'}</DrawerTitle>
          </DrawerHeader>
          <div className="px-4 pb-6 max-h-[60vh] overflow-y-auto">
            {options.map((opt) => (
              <button
                key={opt.value}
                className={cn(
                  'flex items-center justify-between w-full px-3 py-3 text-sm rounded-md transition-colors',
                  opt.value === value ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted'
                )}
                onClick={() => { onValueChange(opt.value); setOpen(false); }}
              >
                {opt.label}
                {opt.value === value && <Check className="w-4 h-4 text-primary" />}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}