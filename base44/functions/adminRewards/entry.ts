import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { isProPlan } from '../../shared/plans.ts';

function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d.toISOString();
}

async function audit(base44, user, action, status, message, details = {}) {
  await base44.asServiceRole.entities.AuditLog.create({
    actor_email: user.email,
    action,
    status,
    target_type: details.target_type,
    target_id: details.target_id,
    message,
    details
  });
}

// Gives one free month of Pro. A customer who already pays for Pro or better keeps their plan
// untouched (reported as credit_due, for a manual credit in Stripe). Months stack.
async function grantManualPro(base44, email, reason) {
  const users = await base44.asServiceRole.entities.User.filter({ email });
  const target = users[0];
  if (!target) return { outcome: 'user_not_found' };
  if (isProPlan(target.plan) && !target.manual_pro_access_until) return { outcome: 'credit_due', plan: target.plan };
  const current = Date.parse(target.manual_pro_access_until || '') || 0;
  const until = addMonths(new Date(Math.max(Date.now(), current)), 1);
  await base44.asServiceRole.entities.User.update(target.id, {
    ...(isProPlan(target.plan) ? {} : { plan: 'pro_monthly' }),
    manual_pro_access_until: until,
    manual_pro_access_reason: reason
  });
  return { outcome: 'granted', until };
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (user?.role !== 'admin') return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });

    const { action, referral_id, suggestion_id, notes } = await req.json();
    const now = new Date().toISOString();

    if (action === 'approve_referral') {
      const referrals = await base44.asServiceRole.entities.Referral.filter({ id: referral_id });
      const referral = referrals[0];
      if (!referral) return Response.json({ error: 'Referral not found' }, { status: 404 });

      const grants: any = {};
      grants.referred = await grantManualPro(base44, referral.referred_email, 'Referral signup manual Pro grant');
      await base44.asServiceRole.entities.Referral.update(referral.id, {
        status: 'approved',
        manual_fulfillment_status: 'fulfilled',
        approved_at: referral.approved_at || now,
        fulfilled_at: now,
        notes: notes || referral.notes
      });

      const existingReward = await base44.asServiceRole.entities.ReferralReward.filter({ referral_id: referral.id });
      if (existingReward.length === 0) {
        await base44.asServiceRole.entities.ReferralReward.create({
          referral_id: referral.id,
          referrer_user_id: referral.referrer_user_id,
          referrer_email: referral.referrer_email,
          referred_user_id: referral.referred_user_id,
          referred_email: referral.referred_email,
          reward_type: 'free_pro_month',
          reward_value: 1,
          reward_status: 'granted',
          granted_at: now,
          idempotency_key: `referral:${referral.id}:free_month`
        });
        grants.referrer = await grantManualPro(base44, referral.referrer_email, 'Referral reward: one free month of Pro');
      }

      const queue = await base44.asServiceRole.entities.ManualFulfillmentQueue.filter({ referral_id: referral.id });
      await Promise.all(queue.map((q) => base44.asServiceRole.entities.ManualFulfillmentQueue.update(q.id, {
        status: 'fulfilled',
        fulfilled_by: user.email,
        fulfilled_at: now,
        notes: notes || q.notes
      })));

      await audit(base44, user, 'referral_approved_reward_granted', 'success', 'Referral approved and reward granted idempotently.', { target_type: 'referral', target_id: referral.id, grants });
      return Response.json({ success: true, grants });
    }

    if (action === 'deny_referral') {
      const referrals = await base44.asServiceRole.entities.Referral.filter({ id: referral_id });
      const referral = referrals[0];
      if (!referral) return Response.json({ error: 'Referral not found' }, { status: 404 });
      await base44.asServiceRole.entities.Referral.update(referral.id, {
        status: 'ineligible',
        reward_status: 'denied',
        manual_fulfillment_status: 'rejected',
        notes: notes || referral.notes
      });
      await audit(base44, user, 'referral_denied', 'denied', 'Referral marked ineligible.', { target_type: 'referral', target_id: referral.id });
      return Response.json({ success: true });
    }

    if (action === 'implement_suggestion') {
      const suggestions = await base44.asServiceRole.entities.SuggestionSubmission.filter({ id: suggestion_id });
      const suggestion = suggestions[0];
      if (!suggestion) return Response.json({ error: 'Suggestion not found' }, { status: 404 });

      const grants: any = {};
      const existingReward = await base44.asServiceRole.entities.SuggestionReward.filter({ suggestion_submission_id: suggestion.id });
      if (existingReward.length === 0) {
        await base44.asServiceRole.entities.SuggestionReward.create({
          user_id: suggestion.user_id,
          user_email: suggestion.user_email,
          suggestion_submission_id: suggestion.id,
          reward_type: 'free_pro_month',
          reward_value: 1,
          reward_status: 'granted',
          granted_at: now,
          idempotency_key: `suggestion:${suggestion.id}:free_month`
        });
        grants.submitter = await grantManualPro(base44, suggestion.user_email, 'Implemented suggestion reward: one free month of Pro');
      }

      await base44.asServiceRole.entities.SuggestionSubmission.update(suggestion.id, {
        status: 'implemented',
        reward_status: 'granted',
        implemented_at: suggestion.implemented_at || now,
        rewarded_at: suggestion.rewarded_at || now,
        implementation_reference: notes || suggestion.implementation_reference
      });
      await audit(base44, user, 'suggestion_implemented_reward_granted', 'success', 'Suggestion implemented and reward granted idempotently.', { target_type: 'suggestion', target_id: suggestion.id, grants });
      return Response.json({ success: true, grants });
    }

    return Response.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error) {
    console.error('adminRewards error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});