import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { SITE_URL } from '../../shared/site.ts';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = ((hash << 5) - hash + seed.charCodeAt(i)) | 0;
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[Math.abs(hash + i * 17 + Date.now()) % alphabet.length];
  }
  return code;
}

async function ensureReferralCode(base44, user) {
  if (user.referral_code) {
    const existing = await base44.asServiceRole.entities.ReferralCode.filter({ code: user.referral_code });
    if (existing.length === 0) {
      await base44.asServiceRole.entities.ReferralCode.create({
        code: user.referral_code,
        user_id: user.id,
        user_email: user.email,
        status: 'active',
        use_count: 0
      });
    }
    return user.referral_code;
  }

  let code = makeCode(user.email || user.id);
  let collisions = await base44.asServiceRole.entities.ReferralCode.filter({ code });
  while (collisions.length > 0) {
    code = makeCode(`${user.email}-${Math.random()}`);
    collisions = await base44.asServiceRole.entities.ReferralCode.filter({ code });
  }

  await base44.asServiceRole.entities.User.update(user.id, { referral_code: code });
  await base44.asServiceRole.entities.ReferralCode.create({
    code,
    user_id: user.id,
    user_email: user.email,
    status: 'active',
    use_count: 0
  });
  return code;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const code = await ensureReferralCode(base44, user);
    const [sentReferrals, receivedReferrals, referralRewards, suggestions, suggestionRewards] = await Promise.all([
      base44.asServiceRole.entities.Referral.filter({ referrer_email: user.email }, '-created_date', 50),
      base44.asServiceRole.entities.Referral.filter({ referred_email: user.email }, '-created_date', 5),
      base44.asServiceRole.entities.ReferralReward.filter({ referrer_email: user.email }, '-created_date', 50),
      base44.asServiceRole.entities.SuggestionSubmission.filter({ user_email: user.email }, '-created_date', 50),
      base44.asServiceRole.entities.SuggestionReward.filter({ user_email: user.email }, '-created_date', 50)
    ]);

    return Response.json({
      referral_code: code,
      referral_link: `${SITE_URL}/signup?ref=${code}`,
      sent_referrals: sentReferrals,
      received_referrals: receivedReferrals,
      referral_rewards: referralRewards,
      suggestions,
      suggestion_rewards: suggestionRewards,
      stats: {
        referrals_count: sentReferrals.length,
        rewards_earned: referralRewards.filter((r) => r.reward_status === 'granted' || r.reward_status === 'redeemed').length,
        suggestions_submitted: suggestions.length,
        suggestion_rewards_earned: suggestionRewards.filter((r) => r.reward_status === 'granted' || r.reward_status === 'redeemed').length
      }
    });
  } catch (error) {
    console.error('referralDashboard error:', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
});