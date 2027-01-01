import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { SITE_URL } from '../../shared/site.ts';

async function audit(base44, action, status, message, details = {}) {
  await base44.asServiceRole.entities.AuditLog.create({
    action,
    status,
    target_type: 'referral',
    message,
    details,
    actor_email: details.actor_email || 'system'
  });
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { referral_code } = await req.json();
    const code = String(referral_code || '').trim().toUpperCase();
    if (!code) return Response.json({ error: 'Referral code is missing.' }, { status: 400 });

    if (user.referred_by_code) {
      return Response.json({ already_claimed: true, message: 'A referral is already attached to this account.' });
    }

    const codeRecords = await base44.asServiceRole.entities.ReferralCode.filter({ code, status: 'active' });
    const codeRecord = codeRecords[0];
    if (!codeRecord) return Response.json({ error: 'Referral code is invalid or expired.' }, { status: 404 });
    if (codeRecord.user_email === user.email) return Response.json({ error: 'You cannot refer yourself.' }, { status: 400 });

    const existing = await base44.asServiceRole.entities.Referral.filter({ referred_email: user.email });
    if (existing.length > 0) {
      return Response.json({ already_claimed: true, referral: existing[0] });
    }

    const now = new Date().toISOString();
    await base44.asServiceRole.entities.User.update(user.id, {
      referred_by_user_id: codeRecord.user_id,
      referred_by_code: code,
      referral_attributed_at: now
    });

    const referral = await base44.asServiceRole.entities.Referral.create({
      referrer_user_id: codeRecord.user_id,
      referrer_email: codeRecord.user_email,
      referred_user_id: user.id,
      referred_email: user.email,
      referred_name: user.full_name,
      referral_code: code,
      status: 'pending',
      reward_status: 'pending',
      manual_fulfillment_status: 'queued',
      discount_applied: false,
      support_notified_at: now
    });

    await base44.asServiceRole.entities.ManualFulfillmentQueue.create({
      user_id: user.id,
      user_email: user.email,
      referral_id: referral.id,
      queue_type: 'referral_pro_grant',
      status: 'queued',
      notes: 'Referral signup detected. Verify eligibility and grant Pro access immediately if approved.'
    });

    await base44.asServiceRole.entities.ReferralCode.update(codeRecord.id, {
      use_count: (codeRecord.use_count || 0) + 1,
      last_used_at: now
    });

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: 'support@oneclickit.online',
      subject: `Referral signup needs Pro grant: ${user.email}`,
      body: `A referred user signed up and needs manual Pro review.\n\nReferred user: ${user.full_name || 'Unknown'} <${user.email}>\nReferrer: ${codeRecord.user_email}\nReferral code: ${code}\nSignup timestamp: ${now}\nAdmin page: ${SITE_URL}/admin\n\nFulfillment instructions: verify the signup and grant Pro membership right away if eligible.`
    });

    await audit(base44, 'referral_claimed', 'success', 'Referral attribution recorded and support notified.', {
      actor_email: user.email,
      referral_id: referral.id,
      referral_code: code
    });

    return Response.json({ success: true, referral });
  } catch (error) {
    console.error('claimReferral error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});