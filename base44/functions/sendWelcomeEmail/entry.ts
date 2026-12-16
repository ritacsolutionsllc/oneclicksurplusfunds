import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const FROM_NAME = 'OneClick SurplusFunds';
const SUBJECT = 'Welcome to OneClick SurplusFunds';

function buildProEmail(name) {
  return `Hi ${name},

Welcome to OneClick SurplusFunds — we're glad to have you join us.

We're excited to support you and make the process as smooth as possible. If you have any questions, concerns, or run into any issues at all, please don't hesitate to let us know. We're here to help.

Thanks again for joining, and welcome aboard.

Best,
OneClick SurplusFunds`;
}

function buildFreeEmail(name) {
  return `Hi ${name},

Welcome to OneClick SurplusFunds — we're glad you're here.

As a Free user, you'll also get 1 week free of Pro if you'd like to try the platform and see what the upgraded features can do for you.

If you have any questions, concerns, or run into any issues at all, please don't hesitate to let us know. We're here to help.

Best,
OneClick SurplusFunds`;
}

function buildGeneralEmail(name) {
  return `Hi ${name},

Welcome to OneClick SurplusFunds — we're glad you're here.

If you have any questions or run into any issues, just let us know. We're here to help.

Best,
OneClick SurplusFunds`;
}

function resolveTemplate(plan) {
  const p = (plan || '').toLowerCase();
  if (!p || p === 'free') return 'free';
  if (p.startsWith('pro')) return 'pro';
  return 'general';
}

function renderBody(template, name) {
  if (template === 'pro') return buildProEmail(name);
  if (template === 'free') return buildFreeEmail(name);
  return buildGeneralEmail(name);
}

async function sendOnce(base44, to, body) {
  await base44.asServiceRole.integrations.Core.SendEmail({
    from_name: FROM_NAME,
    to,
    subject: SUBJECT,
    body,
  });
}

async function processUser(base44, user) {
  if (!user?.email) return { skipped: true, reason: 'no_email' };
  if (user.welcomeEmailSentAt) return { skipped: true, reason: 'already_sent' };

  const name = (user.full_name || '').trim().split(/\s+/)[0] || 'there';
  const template = resolveTemplate(user.plan);
  const body = renderBody(template, name);

  let lastError = null;
  let delivered = false;
  for (let attempt = 1; attempt <= 2 && !delivered; attempt++) {
    try {
      await sendOnce(base44, user.email, body);
      delivered = true;
    } catch (err) {
      lastError = err?.message || String(err);
      console.error(`sendWelcomeEmail: attempt ${attempt} failed for ${user.email}: ${lastError}`);
    }
  }

  await base44.asServiceRole.entities.User.update(user.id, {
    welcomeEmailTemplate: template,
    welcomeEmailSentAt: new Date().toISOString(),
    welcomeEmailStatus: delivered ? 'sent' : 'failed',
    welcomeEmailError: delivered ? null : lastError,
  });

  return { delivered, template, email: user.email, error: delivered ? null : lastError };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    // Internal job: only platform automations / scheduled workflows (run as admin) may call this.
    const __caller = await base44.auth.me().catch(() => null);
    if (__caller?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });


    // Find users who haven't received a welcome email yet
    const users = await base44.asServiceRole.entities.User.list('-created_date', 200);
    const pending = (users || []).filter((u) => u && u.email && !u.welcomeEmailSentAt);

    const results = [];
    for (const user of pending) {
      const r = await processUser(base44, user);
      results.push({ id: user.id, email: user.email, ...r });
    }

    return Response.json({
      success: true,
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error('sendWelcomeEmail: unexpected error', error);
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
});