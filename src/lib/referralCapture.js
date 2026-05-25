import { base44 } from '@/api/base44Client';

export function storeReferralFromUrl() {
  const code = new URLSearchParams(window.location.search).get('ref');
  if (code) localStorage.setItem('oneclick_referral_code', code.trim().toUpperCase());
}

export async function claimStoredReferral() {
  const code = localStorage.getItem('oneclick_referral_code');
  if (!code) return;
  const claimedKey = `oneclick_referral_claimed_${code}`;
  if (localStorage.getItem(claimedKey)) return;
  await base44.functions.invoke('claimReferral', { referral_code: code });
  localStorage.setItem(claimedKey, 'true');
}