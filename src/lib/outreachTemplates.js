// Pre-built outreach sequences for claimant contact.
// County-aware: each template can reference {county}, {state}, {amount}, {claimant}, {your_name}.

export const OUTREACH_TEMPLATES = [
  {
    id: 'initial_letter',
    channel: 'email',
    day: 0,
    label: 'Day 0 — Initial discovery letter',
    subject: 'Important: Funds owed to you from {county}, {state}',
    body: `Dear {claimant},

My name is {your_name}. I'm reaching out because public records indicate that funds of approximately {amount} are being held by {county}, {state} and may be owed to you.

These funds are legitimately yours. I help property owners recover money in situations exactly like this — there is no upfront cost, and you only pay if I successfully recover your funds.

I'd like to schedule a brief call to walk you through the process and answer any questions. You can reach me directly at this email or by replying with a good time to talk.

Sincerely,
{your_name}`,
  },
  {
    id: 'follow_up_1',
    channel: 'email',
    day: 7,
    label: 'Day 7 — Polite follow-up',
    subject: 'Following up: Surplus funds from {county}',
    body: `Hi {claimant},

Just following up on my note from last week about the surplus funds being held by {county}, {state}.

I know these messages can be easy to dismiss, but this is real money — approximately {amount} — that legally belongs to you. The county won't reach out to you about it; they hold the funds for a limited window and then turn them over to the state.

Happy to answer any questions. Even if you don't want to work with me, I'm glad to point you to the form you'd file directly.

— {your_name}`,
  },
  {
    id: 'final_outreach',
    channel: 'email',
    day: 14,
    label: 'Day 14 — Final outreach',
    subject: 'Last note about your {county} funds',
    body: `Hi {claimant},

This is my last note about the {amount} in surplus funds held by {county}, {state}. The filing window is limited, and after that the money typically escheats to the state — which means a much harder recovery process.

If you'd like to move forward, just reply and I'll send the paperwork. If not, no hard feelings — I wanted to make sure you knew the funds existed.

— {your_name}`,
  },
];

export function renderTemplate(template, vars) {
  const v = {
    claimant: vars.claimant || 'there',
    county: vars.county || 'the county',
    state: vars.state || '',
    amount: vars.amount != null ? `$${Number(vars.amount).toLocaleString()}` : 'a recoverable amount',
    your_name: vars.your_name || 'a recovery specialist',
  };
  const replace = (s) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? `{${k}}`);
  return {
    subject: replace(template.subject || ''),
    body: replace(template.body || ''),
  };
}