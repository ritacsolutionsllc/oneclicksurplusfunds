import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { listAllRecords } from '../../shared/entityPaging.ts';

// ─── RETRAIN MODEL ─────────────────────────────────────────────────────────────
// Reads all LeadOutcome records, computes gradient-style weight updates
// via simple gradient descent approximation, and persists to ModelWeights.
// Scheduled weekly — admin-only endpoint.

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // The gradient runs over the whole outcome history, so page the cursor —
    // a single read would silently train on only the first 5,000 samples.
    const outcomes = await listAllRecords(base44.asServiceRole.entities.LeadOutcome, { sort: '-created_date' });
    const n = outcomes.length;

    if (n < 10) {
      return Response.json({ message: 'Not enough training data yet', samples: n });
    }

    // ── Current weights (start from defaults if none stored) ──
    const existing = await base44.asServiceRole.entities.ModelWeights.list();
    const current = existing[0] || {
      weight_amount: 0.00005,
      weight_age: 0.02,
      weight_confidence: 2.0,
      weight_llc: -1.5,
      weight_ai: -1.0,
    };

    // ── Logistic regression gradient descent (1 pass, lr=0.001) ──
    const LR = 0.001;
    let dAmount = 0, dAge = 0, dConf = 0, dLlc = 0, dAi = 0;

    for (const row of outcomes) {
      const amt = (row.amount || 0) * current.weight_amount * 0.000001;
      const age = (60 - Math.min(row.age_days || 120, 60)) * current.weight_age * 0.01;
      const conf = (row.confidence_score || 0.7) * current.weight_confidence;
      const llcPen = (row.is_llc ? 1 : 0) * Math.abs(current.weight_llc);
      const aiPen = (row.ai_flag ? 1 : 0) * Math.abs(current.weight_ai);
      const z = amt + age + conf - llcPen - aiPen;
      const pred = 1 / (1 + Math.exp(-z));
      const err = (row.outcome || 0) - pred;

      dAmount   += err * (row.amount || 0) * 0.000001;
      dAge      += err * (60 - Math.min(row.age_days || 120, 60)) * 0.01;
      dConf     += err * (row.confidence_score || 0.7);
      dLlc      += err * (row.is_llc ? 1 : 0);
      dAi       += err * (row.ai_flag ? 1 : 0);
    }

    const newWeights = {
      weight_amount:     Math.max(0.000001, current.weight_amount     + LR * dAmount / n),
      weight_age:        Math.max(0.001,    current.weight_age        + LR * dAge    / n),
      weight_confidence: Math.max(0.1,      current.weight_confidence + LR * dConf   / n),
      weight_llc:        Math.min(-0.1,     current.weight_llc        - LR * dLlc    / n),
      weight_ai:         Math.min(-0.1,     current.weight_ai         - LR * dAi     / n),
      training_samples: n,
      last_trained_at: new Date().toISOString(),
      version: (current.version || 1) + 1,
    };

    if (existing[0]?.id) {
      await base44.asServiceRole.entities.ModelWeights.update(existing[0].id, newWeights);
    } else {
      await base44.asServiceRole.entities.ModelWeights.create(newWeights);
    }

    console.log(`Model retrained on ${n} samples. Weights:`, newWeights);

    return Response.json({ success: true, samples: n, weights: newWeights });
  } catch (error) {
    console.error('retrainModel error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});