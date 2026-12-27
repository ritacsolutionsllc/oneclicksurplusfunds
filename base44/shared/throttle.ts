// Shared throttling helpers backed by SystemSetting, written with the service role.
//
// Two callers need this:
//  - scheduled jobs that run with no user token (schedulerGate), so an anonymous
//    caller cannot drive a privileged job more often than its schedule;
//  - public endpoints that must not be callable in a loop (consumeRateLimit).

async function settingRow(base44: any, key: string) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key });
  const list = Array.isArray(rows) ? rows : (rows?.items || []);
  return list[0] || null;
}

// Anonymous callers are treated as the workflow scheduler: one run per window,
// keyed by the job name, so a public caller cannot re-run the job off-schedule.
export async function schedulerGate(base44: any, key: string, minMs: number): Promise<boolean> {
  const svc = base44.asServiceRole.entities.SystemSetting;
  const k = `job_last_run:${key}`;
  const row = await settingRow(base44, k);
  const last = Date.parse(row?.value || '') || 0;
  if (Date.now() - last < minMs) return false;
  const now = new Date().toISOString();
  if (row) await svc.update(row.id, { value: now });
  else await svc.create({ key: k, category: 'system_parameter', label: `Last run: ${key}`, value_type: 'string', value: now, enabled: true });
  return true;
}

// Fixed-window counter. Returns false once `max` hits have landed inside `windowMs`.
// A settings read/write hiccup never blocks the caller — the platform's own
// per-user request limits remain the backstop.
export async function consumeRateLimit(base44: any, key: string, max: number, windowMs: number): Promise<boolean> {
  const svc = base44.asServiceRole.entities.SystemSetting;
  const k = `rate_limit:${key}`;
  let row: any = null;
  try { row = await settingRow(base44, k); } catch (_) { return true; }

  const now = Date.now();
  let state: { count: number; reset_at: number } = { count: 0, reset_at: 0 };
  try {
    const parsed = JSON.parse(row?.value || '{}');
    if (parsed && typeof parsed.count === 'number' && typeof parsed.reset_at === 'number') state = parsed;
  } catch (_) { /* corrupt row: start a fresh window */ }

  if (!state.reset_at || now >= state.reset_at) state = { count: 0, reset_at: now + windowMs };
  if (state.count >= max) return false;
  state.count += 1;

  const value = JSON.stringify(state);
  try {
    if (row) await svc.update(row.id, { value });
    else await svc.create({ key: k, category: 'system_parameter', label: `Rate limit: ${key}`, value_type: 'string', value, enabled: true });
  } catch (_) { /* counting is best-effort */ }
  return true;
}

// First forwarded client IP, when the edge provides one. '' when unknown.
export function clientIp(req: Request): string {
  const fwd = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return fwd
    || (req.headers.get('cf-connecting-ip') || '').trim()
    || (req.headers.get('x-real-ip') || '').trim();
}