import React, { useRef, useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, PenLine, RotateCcw, Send, AlertCircle, Loader2 } from 'lucide-react';

export default function PortalEsign({ doc, claimantName, token, onSigned }) {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [hasSig, setHasSig] = useState(false);
  const [typed, setTyped] = useState('');
  const [mode, setMode] = useState('draw'); // 'draw' | 'type'
  const [fullName, setFullName] = useState(claimantName || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  // Canvas drawing
  useEffect(() => {
    if (mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b';
  }, [mode]);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { x, y } = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  };

  const draw = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getPos(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSig(true);
  };

  const endDraw = () => setDrawing(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSig(false);
  };

  const getSignatureData = () => {
    if (mode === 'type') {
      if (!typed.trim()) return null;
      // Render typed signature to a canvas and export as dataURL
      const c = document.createElement('canvas');
      c.width = 400; c.height = 80;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, 400, 80);
      ctx.font = 'italic 32px Georgia, serif';
      ctx.fillStyle = '#1e293b';
      ctx.fillText(typed, 20, 55);
      return c.toDataURL('image/png');
    }
    const canvas = canvasRef.current;
    if (!canvas || !hasSig) return null;
    return canvas.toDataURL('image/png');
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) { setError('Please enter your full legal name.'); return; }
    const sigData = getSignatureData();
    if (!sigData) { setError('Please provide your signature above.'); return; }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/functions/submitSignature`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          doc_id: doc.id,
          doc_type: doc.doc_type || doc.name,
          signer_name: fullName,
          signature_data: sigData,
          signed_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error('Submission failed');
      setSubmitted(true);
      onSigned?.();
    } catch (e) {
      setError('Could not submit your signature. Please try again or contact your case manager.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card className="p-8 text-center space-y-3 border-success-soft bg-success-soft/30">
        <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
        <h3 className="font-display text-2xl">Document Signed!</h3>
        <p className="text-muted-foreground text-sm max-w-sm mx-auto">
          Your signature has been recorded. Your case manager will be notified and will move your case forward.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-5">
      <div>
        <h3 className="font-display text-xl flex items-center gap-2">
          <PenLine className="w-5 h-5 text-primary" /> Sign: {doc.name}
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Review the document above, then provide your electronic signature below. This is legally binding.
        </p>
      </div>

      {/* Legal name */}
      <div>
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Your Full Legal Name *</Label>
        <Input
          className="mt-1.5"
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Jane Doe"
        />
      </div>

      {/* Mode toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => { setMode('draw'); setHasSig(false); }}
          className={`flex-1 py-2 rounded-md text-sm font-medium border transition-colors ${mode === 'draw' ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:bg-muted'}`}
        >
          ✍️ Draw signature
        </button>
        <button
          onClick={() => { setMode('type'); }}
          className={`flex-1 py-2 rounded-md text-sm font-medium border transition-colors ${mode === 'type' ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:bg-muted'}`}
        >
          ⌨️ Type signature
        </button>
      </div>

      {/* Signature input */}
      {mode === 'draw' ? (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-muted-foreground">Draw your signature in the box below</span>
            <Button size="sm" variant="ghost" onClick={clearCanvas} className="text-xs h-7">
              <RotateCcw className="w-3 h-3 mr-1" /> Clear
            </Button>
          </div>
          <canvas
            ref={canvasRef}
            width={500}
            height={120}
            className="w-full rounded-lg border-2 border-dashed border-border bg-white cursor-crosshair touch-none"
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={endDraw}
          />
        </div>
      ) : (
        <div>
          <Label className="text-xs text-muted-foreground">Type your name as your signature</Label>
          <input
            className="mt-1.5 w-full text-3xl border-b-2 border-foreground bg-transparent outline-none py-2 font-serif italic text-foreground placeholder:text-muted-foreground/40"
            style={{ fontFamily: 'Georgia, serif' }}
            placeholder="Your name..."
            value={typed}
            onChange={e => setTyped(e.target.value)}
          />
        </div>
      )}

      {/* Disclosure */}
      <p className="text-[11px] text-muted-foreground leading-relaxed border border-border rounded-md p-3 bg-muted/30">
        By clicking "Submit Signature" you agree that your electronic signature is the legal equivalent of your manual/handwritten signature and you consent to be legally bound by this document.
        Signed on: <strong>{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</strong>.
      </p>

      {error && (
        <div className="flex items-center gap-2 text-sm text-critical bg-critical-soft rounded-md px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <Button
        className="w-full"
        onClick={handleSubmit}
        disabled={submitting || (!hasSig && !typed.trim())}
      >
        {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
        {submitting ? 'Submitting…' : 'Submit Signature'}
      </Button>
    </Card>
  );
}