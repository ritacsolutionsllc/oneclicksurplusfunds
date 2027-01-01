// Shared in-memory mocks for Base44 SDK + Stripe (no network, no real keys).
export const state: any = { db: {}, stripe: {}, calls: [] as string[] };
export function reset(seed: Record<string, any[]> = {}, stripe: any = {}) {
  state.db = JSON.parse(JSON.stringify(seed));
  state.stripe = stripe;
  state.calls = [];
  state.nextId = 1;
  state.onUserRead = null;
}
function match(r: any, q: any) { return Object.entries(q || {}).every(([k, v]) => r[k] === v); }
function entity(name: string, sdkPages: boolean) {
  const rows = () => (state.db[name] ||= []);
  return {
    async filter(q: any, sort?: any, limit?: any) {
      state.calls.push(`${name}.filter`);
      let out = rows().filter((r: any) => match(r, q));
      if (typeof sort === 'object' && sort !== null) {
        // >=0.8.54 options form returns a page; 0.8.25 would send it as a sort param and still return an array
        if (sdkPages) return { items: out.slice(0, sort.limit || 50) };
        return out;
      }
      if (limit) out = out.slice(0, limit);
      return out;
    },
    async get(id: string) {
      if (name === 'User' && typeof state.onUserRead === 'function') state.onUserRead(id);
      const r = rows().find((x: any) => x.id === id);
      if (!r) throw new Error('not found');
      return r;
    },
    async create(d: any) {
      if (state.failCreate === name) throw new Error('boom');
      const r = { id: `${name}_${state.nextId++}`, ...d }; rows().push(r); state.calls.push(`${name}.create`); return r;
    },
    async update(id: string, d: any) { const r = rows().find((x: any) => x.id === id); if (!r) throw new Error('nf'); Object.assign(r, d); state.calls.push(`${name}.update`); return r; },
    async delete(id: string) { state.db[name] = rows().filter((x: any) => x.id !== id); },
  };
}
export function makeSdk(sdkPages: boolean) {
  return {
    createClientFromRequest(req: Request) {
      const ents = new Proxy({}, { get: (_t, n: string) => entity(n, sdkPages) });
      return {
        auth: { async me() { if (!state.user) throw new Error('Authentication required to view users'); return state.user; } },
        entities: ents,
        asServiceRole: { entities: ents, integrations: { Core: { async SendEmail() { state.calls.push('SendEmail'); } } } },
      };
    },
  };
}
export class StripeMock {
  webhooks = {
    async constructEventAsync(body: string, sig: string, _secret: string) {
      if (sig !== 'valid') throw new Error('No signatures found matching the expected signature');
      return JSON.parse(body);
    },
  };
  customers = { async retrieve(id: string) { state.calls.push('stripe.customers.retrieve'); const c = state.stripe.customers?.[id]; if (!c) throw new Error('No such customer'); return c; },
                async list() { return { data: [] }; } };
  charges = { async retrieve(id: string) { return state.stripe.charges?.[id]; } };
  subscriptions = { async retrieve(id: string) {
    if (state.stripe.outage) throw new Error('stripe is down');
    const sub = state.stripe.subscriptions?.[id];
    if (!sub && state.stripe.strictSubscriptions) throw Object.assign(new Error('No such subscription'), { code: 'resource_missing' });
    return sub;
  } };
  checkout = { sessions: {
    async list(p: any) { return { data: (state.stripe.sessions || []).filter((s: any) => s.payment_intent === p.payment_intent) }; },
    async create(params?: any, options?: any) {
      state.calls.push('stripe.checkout.sessions.create');
      state.lastCheckoutCreate = { params, options };
      return { url: 'https://checkout.example/test', id: 'cs_test_x' };
    },
    async retrieve(id: string) { const s = state.stripe.sessionsById?.[id]; if (!s) throw new Error('No such checkout.session'); return s; },
  } };
  billingPortal = { sessions: { async create(p?: any) { state.calls.push('portal.create'); state.lastPortalCreate = p; return { url: 'https://portal.example' }; } } };
  coupons = { async create() { return { id: 'co_x' }; } };
  constructor(_k?: string, _o?: any) {}
}
export function post(body: any, headers: Record<string, string> = {}) {
  return new Request('https://app.example/fn', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
}
// Capture Deno.serve handlers.
export const served: any = { handler: null };
(Deno as any).serve = (h: any) => { served.handler = h; return {} as any; };
