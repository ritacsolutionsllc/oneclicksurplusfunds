import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const STATUS_META = 'prerender-status-code';

export default function PageNotFound() {
  // Tells the prerenderer to answer crawlers with a real 404 instead of a soft one.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = STATUS_META;
    meta.content = '404';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full text-center">
        <h1 className="font-display text-4xl text-foreground">We can't find that page</h1>
        <p className="text-muted-foreground mt-3">The link may be old, or the address may have a typo.</p>
        <div className="flex flex-wrap justify-center gap-3 mt-7">
          <Button asChild><Link to="/">Go to the homepage</Link></Button>
          <Button asChild variant="outline"><Link to="/knowledge-base">Search help</Link></Button>
        </div>
      </div>
    </main>
  );
}
